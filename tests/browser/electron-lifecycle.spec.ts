// Electron carrier lifecycle face (plan R3): lease release ordering, disposal
// joining, pending-acquire abort races, and guest loss/rebuild semantics.
import { describe, expect, it, vi } from 'vitest'
import { ElectronPlusWebViewImpl } from '../../src/client/electron/frame.ts'
import type { DesktopBrowserLeaseId, DesktopBrowserReservation } from '../../src/types.ts'
import { createFakeBridge, createFakeWebview, resolvedWorkspace, stubPresentation } from './electron-harness.ts'

const TARGET = { kind: 'https' as const, url: 'https://example.com/', title: 'example.com' }

function makeLab() {
  const webview = createFakeWebview()
  const fake = createFakeBridge()
  const presentation = stubPresentation(webview)
  const frame = new ElectronPlusWebViewImpl(
    { initial: undefined, persist: vi.fn(), openRequested: vi.fn(), contextMenu: vi.fn() }, fake.bridge, resolvedWorkspace(), presentation)
  return { frame, webview, fake, presentation }
}

async function boot(lab: ReturnType<typeof makeLab>): Promise<void> {
  lab.frame.attach()
  lab.frame.loadUrl(TARGET)
  await vi.waitFor(() => { expect(lab.presentation.present).toHaveBeenCalled() })
  lab.webview.emit('dom-ready')
  await vi.waitFor(() => { expect(lab.webview.loadURL).toHaveBeenCalled() })
}

describe('disposal and lease release', () => {
  it('dispose releases the acquired lease exactly once; repeated dispose joins the same promise', async () => {
    const lab = makeLab()
    await boot(lab)
    const first = lab.frame.dispose()
    const second = lab.frame.dispose()
    expect(first).toBe(second)
    await Promise.all([first, second])
    expect(lab.fake.release).toHaveBeenCalledTimes(1)
  })

  it('detach drops the guest and releases the lease', async () => {
    const lab = makeLab()
    await boot(lab)
    lab.frame.detach()
    await vi.waitFor(() => { expect(lab.fake.release).toHaveBeenCalledTimes(1) })
    await lab.frame.dispose()
  })
})

describe('pending-acquire abort race', () => {
  it('abort while acquire is pending releases the reservation immediately', async () => {
    const webview = createFakeWebview()
    const fake = createFakeBridge()
    let resolveAcquire: (value: DesktopBrowserReservation) => void = () => {}
    fake.acquire.mockImplementationOnce(() => new Promise<DesktopBrowserReservation>(resolve0 => { resolveAcquire = resolve0 }))
    const presentation = stubPresentation(webview)
    const frame = new ElectronPlusWebViewImpl(
      { initial: undefined, persist: vi.fn(), openRequested: vi.fn(), contextMenu: vi.fn() }, fake.bridge, resolvedWorkspace(), presentation)
    frame.attach()
    frame.loadUrl(TARGET)
    await Promise.resolve()
    frame.detach() // aborts the attachment while acquire is in flight
    resolveAcquire({ lease: 'late' as unknown as DesktopBrowserLeaseId, partition: 'p' })
    await vi.waitFor(() => { expect(fake.release).toHaveBeenCalledWith('late') })
    await frame.dispose()
  })
})

describe('guest loss and rebuild', () => {
  it('render-process-gone drops the guest into a retryable failure state, then reload rebuilds', async () => {
    const lab = makeLab()
    await boot(lab)
    lab.webview.emit('render-process-gone')
    await vi.waitFor(() => { expect(lab.fake.release).toHaveBeenCalledTimes(1) })
    expect(lab.frame.getSnapshot().error).toBeDefined()
    expect(lab.frame.getSnapshot().loading).toBe(false)
    lab.frame.reload()
    await vi.waitFor(() => { expect(lab.fake.acquire).toHaveBeenCalledTimes(2) }, { timeout: 3000 })
    await lab.frame.dispose()
    await vi.waitFor(() => { expect(lab.fake.release).toHaveBeenCalledTimes(2) })
  })

  it('openRequested subscription is torn down with the guest (unsubscribe on abort)', async () => {
    const webview = createFakeWebview()
    const fake = createFakeBridge()
    const presentation = stubPresentation(webview)
    const openRequested = vi.fn()
    const frame = new ElectronPlusWebViewImpl(
      { initial: undefined, persist: vi.fn(), openRequested, contextMenu: vi.fn() }, fake.bridge, resolvedWorkspace(), presentation)
    frame.attach()
    frame.loadUrl(TARGET)
    await vi.waitFor(() => { expect(presentation.present).toHaveBeenCalled() })
    webview.emit('dom-ready')
    await vi.waitFor(() => { expect(webview.loadURL).toHaveBeenCalled() })
    frame.detach()
    await vi.waitFor(() => { expect(fake.release).toHaveBeenCalled() })
    fake.emitOpen('lease-session:test', 'https://after.example/')
    expect(openRequested).not.toHaveBeenCalled()
    await frame.dispose()
  })
})
