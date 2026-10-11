// Electron carrier unit face (plan R3): element attributes, navigation flow,
// event projection, and command short-circuits. Fake-webview harness paradigm.
import { describe, expect, it, vi } from 'vitest'
import { ElectronPlusPresentation } from '../../src/client/electron/presentation.ts'
import { ElectronPlusWebViewImpl } from '../../src/client/electron/frame.ts'
import type { DesktopBrowserLeaseId } from '../../src/types.ts'
import { createFakeBridge, createFakeWebview, resolvedWorkspace, stubPresentation } from './electron-harness.ts'
import type { BrowserPlusTabState } from '../../src/client/browser/persistence.ts'

const TARGET = { kind: 'https' as const, url: 'https://example.com/', title: 'example.com' }

interface Lab {
  readonly frame: ElectronPlusWebViewImpl
  readonly webview: ReturnType<typeof createFakeWebview>
  readonly fake: ReturnType<typeof createFakeBridge>
  readonly presentation: ReturnType<typeof stubPresentation>
  readonly persist: ReturnType<typeof vi.fn>
  readonly openRequested: ReturnType<typeof vi.fn>
  /** attach + load + wait guest present + fire dom-ready + wait loadURL. */
  boot(): Promise<void>
}

function makeLab(overrides?: { contextMenu?: (point: { x: number; y: number }) => void }): Lab {
  const webview = createFakeWebview()
  const fake = createFakeBridge()
  const presentation = stubPresentation(webview)
  const persist = vi.fn()
  const openRequested = vi.fn()
  const contextMenu = overrides?.contextMenu ?? vi.fn()
  const frame = new ElectronPlusWebViewImpl(
    { initial: undefined, persist, openRequested, contextMenu }, fake.bridge, resolvedWorkspace(), presentation)
  return {
    frame, webview, fake, presentation, persist, openRequested,
    boot: async () => {
      frame.attach()
      frame.loadUrl(TARGET)
      await vi.waitFor(() => { expect(presentation.present).toHaveBeenCalled() })
      webview.emit('dom-ready')
      await vi.waitFor(() => { expect(webview.loadURL).toHaveBeenCalledWith('https://example.com/') })
    },
  }
}

describe('presentation.createElement carries reservation values verbatim (R3)', () => {
  it('sets name=lease, partition, allowpopups, about:blank#lease src, and the routing data attribute', () => {
    const presentation = new ElectronPlusPresentation({ mounted: () => {}, unmounted: () => {} })
    const element = presentation.createElement({ lease: 'L1' as unknown as DesktopBrowserLeaseId, partition: 'dsh-x' })
    expect(element.getAttribute('name')).toBe('L1')
    expect(element.getAttribute('partition')).toBe('dsh-x')
    expect(element.hasAttribute('allowpopups')).toBe(true)
    expect(element.getAttribute('src')).toBe('about:blank#L1')
    expect(element.dataset.sidebarBrowserFrame).toBe('webview')
  })
})

describe('navigation flow and event projection', () => {
  it('context-menu suppresses the native menu and forwards the params verbatim as host client coordinates (F7 H1 + plan-018 T61)', async () => {
    const contextMenu = vi.fn()
    const lab = makeLab({ contextMenu })
    await lab.boot()
    const preventDefault = vi.fn()
    lab.webview.emit('context-menu', { params: { x: 980, y: 400 }, preventDefault })
    expect(preventDefault).toHaveBeenCalledTimes(1) // the guest Chromium menu (and its OS dim-behind) never opens
    expect(contextMenu).toHaveBeenCalledWith({ x: 980, y: 400 })
    await lab.frame.dispose()
  })

  it('loadUrl -> guest -> dom-ready -> loadURL -> did-navigate observes target and persists checkpoint', async () => {
    const lab = makeLab()
    await lab.boot()
    lab.webview.setNative({ url: 'https://example.com/', title: 'Example', loading: false })
    lab.webview.emit('did-navigate')
    await vi.waitFor(() => {
      const state = lab.frame.getSnapshot()
      expect(state.address).toBe('observed')
      expect(state.target?.title).toBe('Example')
      expect(state.loading).toBe(false)
    })
    const checkpoint: BrowserPlusTabState = lab.persist.mock.calls.at(-1)![0]
    expect(checkpoint.entries[0]).toEqual({ ...TARGET, title: 'Example' })
    await lab.frame.dispose()
  })

  it('first observed document clears native history once', async () => {
    const lab = makeLab()
    await lab.boot()
    lab.webview.setNative({ url: 'https://example.com/' })
    lab.webview.emit('did-navigate')
    await vi.waitFor(() => { expect(lab.webview.clearHistory).toHaveBeenCalledTimes(1) })
    lab.webview.emit('did-navigate')
    await Promise.resolve()
    expect(lab.webview.clearHistory).toHaveBeenCalledTimes(1)
    await lab.frame.dispose()
  })

  it('same URL+title observation does not re-persist the checkpoint (dedup)', async () => {
    const lab = makeLab()
    await lab.boot()
    lab.webview.setNative({ url: 'https://example.com/', title: 'Example', loading: false })
    lab.webview.emit('did-navigate')
    await vi.waitFor(() => { expect(lab.persist).toHaveBeenCalled() })
    const callsAfterFirst = lab.persist.mock.calls.length
    lab.webview.emit('did-navigate')
    lab.webview.emit('did-navigate')
    await Promise.resolve()
    expect(lab.persist.mock.calls.length).toBe(callsAfterFirst)
    lab.webview.setNative({ url: 'https://example.com/', title: 'Changed' })
    lab.webview.emit('did-navigate')
    await vi.waitFor(() => { expect(lab.persist.mock.calls.length).toBe(callsAfterFirst + 1) })
    await lab.frame.dispose()
  })

  it('same-URL observed load short-circuits to reload, and the reload path keeps address observed (plan-009 T53 gate audit)', async () => {
    const lab = makeLab()
    await lab.boot()
    lab.webview.setNative({ url: 'https://example.com/', loading: false })
    lab.webview.emit('did-navigate')
    await vi.waitFor(() => { expect(lab.frame.getSnapshot().address).toBe('observed') })
    lab.frame.loadUrl({ ...TARGET })
    expect(lab.webview.reload).toHaveBeenCalled()
    expect(lab.webview.loadURL).toHaveBeenCalledTimes(1)
    // The reload leg only touches loading/error: address stays observed across
    // the whole edge, so the controller's maybeAutoRetranslate address gate
    // never blocks the address-bar same-URL path from retranslating.
    lab.webview.setNative({ loading: true })
    lab.webview.emit('did-start-loading')
    expect(lab.frame.getSnapshot().address).toBe('observed')
    lab.webview.setNative({ loading: false })
    lab.webview.emit('did-stop-loading')
    expect(lab.frame.getSnapshot().address).toBe('observed')
    await lab.frame.dispose()
  })

  it('empty getTitle falls back to the hostname', async () => {
    const lab = makeLab()
    await lab.boot()
    lab.webview.setNative({ url: 'https://example.com/', title: '', loading: false })
    lab.webview.emit('did-navigate')
    await vi.waitFor(() => { expect(lab.frame.getSnapshot().target?.title).toBe('example.com') })
    await lab.frame.dispose()
  })

  it('main-frame failure (code != -3) sets error and keeps history flags; -3 and sub-frame ignored', async () => {
    const lab = makeLab()
    await lab.boot()
    lab.webview.emit('did-navigate') // first observation clears the bootstrap history entry
    await vi.waitFor(() => { expect(lab.frame.getSnapshot().address).toBe('observed') })
    expect(lab.frame.getSnapshot().canGoBack).toBe(false)
    lab.webview.setNative({ url: 'https://example.com/second', loading: false, canGoBack: true })
    lab.webview.emit('did-navigate')
    await vi.waitFor(() => { expect(lab.frame.getSnapshot().canGoBack).toBe(true) })
    lab.webview.emit('did-fail-load', { isMainFrame: false, errorCode: -105, errorDescription: 'sub' })
    expect(lab.frame.getSnapshot().error).toBeUndefined()
    lab.webview.emit('did-fail-load', { isMainFrame: true, errorCode: -3, errorDescription: 'aborted' })
    expect(lab.frame.getSnapshot().error).toBeUndefined()
    lab.webview.emit('did-fail-load', { isMainFrame: true, errorCode: -105, errorDescription: 'NAME_NOT_RESOLVED' })
    const failed = lab.frame.getSnapshot()
    expect(failed.error).toEqual({ code: -105, description: 'NAME_NOT_RESOLVED' })
    expect(failed.loading).toBe(false)
    expect(failed.canGoBack).toBe(true)
    await lab.frame.dispose()
  })

  it('goBack delegates only when the provider reports availability', async () => {
    const lab = makeLab()
    lab.frame.goBack()
    expect(lab.webview.goBack).not.toHaveBeenCalled()
    await lab.boot()
    lab.webview.emit('did-navigate') // first observation clears the bootstrap history entry
    lab.webview.setNative({ url: 'https://example.com/second', canGoBack: true, loading: false })
    lab.webview.emit('did-navigate')
    await vi.waitFor(() => { expect(lab.frame.getSnapshot().canGoBack).toBe(true) })
    lab.frame.goBack()
    expect(lab.webview.goBack).toHaveBeenCalled()
    await lab.frame.dispose()
  })

  it('openRequested forwards approved URLs and stops after dispose', async () => {
    const lab = makeLab()
    await lab.boot()
    lab.fake.emitOpen('lease-session:test', 'https://opened.example/')
    expect(lab.openRequested).toHaveBeenCalledWith('https://opened.example/')
    await lab.frame.dispose()
    lab.fake.emitOpen('lease-session:test', 'https://after.example/')
    expect(lab.openRequested).toHaveBeenCalledTimes(1)
  })
})

describe('page channel carrier face (T31/S1: delegation and live-guest guard)', () => {
  it('runInPage delegates to the attached webview executeJavaScript', async () => {
    const lab = makeLab()
    await lab.boot()
    lab.webview.emit('dom-ready')
    const outcome = await lab.frame.page!.runInPage('1 + 1')
    expect(lab.webview.executeJavaScript).toHaveBeenCalledWith('1 + 1')
    expect(outcome).toBe(2)
    await lab.frame.dispose()
  })

  it('runInPage rejects before a guest attaches (classified caller error, no crash)', async () => {
    const lab = makeLab()
    await expect(lab.frame.page!.runInPage('1 + 1')).rejects.toThrow(/no live guest/)
    await lab.frame.dispose()
  })

  it('insertCss delegates to the attached webview', async () => {
    const lab = makeLab()
    await lab.boot()
    lab.webview.emit('dom-ready')
    await lab.frame.page!.insertCss('[data-bp-tr]{}')
    expect(lab.webview.insertCSS).toHaveBeenCalledWith('[data-bp-tr]{}')
    await lab.frame.dispose()
  })
})

describe('viewport size-mode carrier (plan-011 T40)', () => {
  it('a mode set before any guest exists presets createElement with the mode UA', async () => {
    const lab = makeLab()
    lab.frame.viewport!.setMode('mobile', { width: 390, height: 844 })
    lab.frame.attach()
    lab.frame.loadUrl(TARGET)
    await vi.waitFor(() => { expect(lab.presentation.createElement).toHaveBeenCalled() })
    const [, userAgent] = (lab.presentation.createElement as ReturnType<typeof vi.fn>).mock.calls.at(-1)!
    expect(userAgent).toContain('iPhone')
    await lab.frame.dispose()
  })

  it('setMode applies the UA immediately and reloads only when idle', async () => {
    const lab = makeLab()
    await lab.boot()
    lab.frame.viewport!.setMode('pad', { width: 820, height: 1180 })
    expect(lab.webview.setUserAgent).toHaveBeenLastCalledWith(expect.stringContaining('iPad'))
    expect(lab.webview.reload).toHaveBeenCalledTimes(1)
    lab.webview.setNative({ loading: true })
    lab.webview.emit('did-start-loading')
    lab.frame.viewport!.setMode('mobile', { width: 390, height: 844 })
    expect(lab.webview.setUserAgent).toHaveBeenLastCalledWith(expect.stringContaining('iPhone'))
    expect(lab.webview.reload).toHaveBeenCalledTimes(1) // navigation in flight: UA-only
    await lab.frame.dispose()
  })

  it('free restores the lazily captured default, never a mode UA', async () => {
    const lab = makeLab()
    await lab.boot() // override-free guest: dom-ready captures 'fake-desktop-ua'
    lab.frame.viewport!.setMode('mobile', { width: 390, height: 844 })
    lab.frame.viewport!.setMode('free', { width: 0, height: 0 })
    expect(lab.webview.setUserAgent).toHaveBeenLastCalledWith(expect.not.stringContaining('iPhone'))
    await lab.frame.dispose()
  })
})

describe('viewport default-UA capture edge guards (plan-011 stage-4 SF-2)', () => {
  it('a setMode in the creation->dom-ready window never feeds the default capture', async () => {
    const lab = makeLab()
    lab.frame.attach()
    lab.frame.loadUrl(TARGET)
    await vi.waitFor(() => { expect(lab.presentation.createElement).toHaveBeenCalled() })
    lab.frame.viewport!.setMode('mobile', { width: 390, height: 844 }) // before dom-ready
    lab.webview.emit('dom-ready')
    lab.frame.viewport!.setMode('free', { width: 0, height: 0 })
    expect(lab.webview.setUserAgent).toHaveBeenLastCalledWith(expect.not.stringContaining('iPhone')) // the mode UA must never become the default
    await lab.frame.dispose()
  })
})

describe('UA sanitization at dom-ready (plan-015 T51)', () => {
  it('an override-free guest leaves dom-ready with the Electron token stripped from its live UA', async () => {
    const lab = makeLab()
    ;(lab.webview.setUserAgent as unknown as ReturnType<typeof vi.fn>).mockClear()
    await lab.boot()
    const calls = (lab.webview.setUserAgent as ReturnType<typeof vi.fn>).mock.calls.map(call => String(call[0]))
    expect(calls.some(ua => ua.includes('Electron'))).toBe(false)
    expect(lab.webview.reload).not.toHaveBeenCalled() // sanitization is not a reload
    await lab.frame.dispose()
  })
})
