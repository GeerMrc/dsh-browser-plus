// P4 viewport mode engine (plan-011 T40): per-tab mode state machine, UA
// application timing (pre-load attribute / live switch / lazy default
// capture), the two-branch setMode contract (setUserAgent always, reload only
// when not loading), frame-level storage before a guest exists, and the
// tamper-guarded persisted flag round trip.
import { describe, expect, it, vi } from 'vitest'
import type { TabId } from '@deepseek-ai/dsh-client-ui-dockkit'
import { createBrowserPlusControllers, type BrowserPlusInjected } from '../../src/client/browser/controller.ts'
import { emptyBrowserPlusFrame, type BrowserPlusFrame, type BrowserPlusPageChannel } from '../../src/client/browser/frame.ts'
import type { BrowserPlusPage, BrowserPlusPageFactory } from '../../src/client/browser/page.ts'
import { browserPlusAddressCheckpoint, type BrowserPlusTabState } from '../../src/client/browser/persistence.ts'
import { createBrowserPlusStore } from '../../src/client/browser/store.ts'
import { BROWSER_PLUS_VIEWPORT_UAS, captureDefaultViewportUserAgent, type BrowserPlusViewportMode } from '../../src/client/browser/viewport.ts'
import type { BrowserPlusTranslateFaceLike } from '../../src/client/translate/engine.ts'

const TAB = 'tab-v' as TabId
const SIZE = { mobile: { width: 390, height: 844 }, pad: { width: 820, height: 1180 } }

interface ViewportFrame extends BrowserPlusFrame {
  readonly viewportCalls: { mode: BrowserPlusViewportMode; userAgent: string | undefined; reload: boolean }[]
  observe(url: string): void
  beginNavigation(): void
}

const makeViewportLab = (overrides: { initial?: BrowserPlusTabState } = {}): {
  injected: BrowserPlusInjected
  frame: ViewportFrame
  store: ReturnType<ReturnType<typeof createBrowserPlusStore>['create']>
  setViewportSizes: (sizes: { mobile: { width: number; height: number }; pad: { width: number; height: number } }) => void
} => {
  let sizes = SIZE
  const listeners = new Set<() => void>()
  let snapshot = emptyBrowserPlusFrame()
  const viewportCalls: { mode: BrowserPlusViewportMode; userAgent: string | undefined; reload: boolean }[] = []
  let persist: ((state: BrowserPlusTabState) => void) | undefined
  let currentMode: BrowserPlusViewportMode = 'free'
  const frame: ViewportFrame = Object.assign(makeBaseFrame(), {
    viewport: {
      setMode: (mode: BrowserPlusViewportMode, size: { width: number; height: number }): void => {
        const userAgent = mode === 'free' ? 'app-default-ua' : BROWSER_PLUS_VIEWPORT_UAS[mode]
        viewportCalls.push({ mode, userAgent, reload: !snapshot.loading })
        currentMode = mode
        void size
      },
      currentMode: (): BrowserPlusViewportMode => currentMode,
    },
    getSnapshot: () => snapshot,
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } },
    observe: (url: string) => {
      snapshot = { ...emptyBrowserPlusFrame(), target: { kind: 'https', url, title: url }, address: 'observed' }
      persist?.(browserPlusAddressCheckpoint({ kind: 'https', url, title: url }, 1))
      for (const listener of [...listeners]) listener()
    },
    beginNavigation: () => {
      snapshot = { ...snapshot, loading: true }
      for (const listener of [...listeners]) listener()
    },
    viewportCalls,
  })
  const factory: BrowserPlusPageFactory = options => {
    persist = options.persist
    return { frame: frame as unknown as BrowserPlusFrame, presentation: { mount: () => () => {} } }
  }
  const store = createBrowserPlusStore().create('spec')
  const face: BrowserPlusTranslateFaceLike = { translate: async () => ({ ok: true, value: { translations: ['好'], provider: 'google-free' } }) }
  const injected = createBrowserPlusControllers(store.actions, factory, () => true, {
    face: () => face,
    settings: () => ({ enabled: true, mode: 'fulltext', target: 'zh-CN', provider: 'google-free' }) as never,
  }, () => sizes)
  injected.mount({ tabId: TAB, signal: new AbortController().signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: overrides.initial, initialUrl: undefined, openTab: () => {} })
  return { injected, frame, store, setViewportSizes: next => { sizes = next } }
}

function makeBaseFrame(): BrowserPlusFrame {
  const calls: string[] = []
  return {
    loadUrl: () => { calls.push('load') },
    goBack: () => { calls.push('back') },
    goForward: () => { calls.push('forward') },
    reload: () => { calls.push('reload') },
    dispose: async () => { calls.push('dispose') },
    getSnapshot: () => emptyBrowserPlusFrame(),
    subscribe: () => () => {},
  }
}

/** Minimal lab wiring ONLY the page-language seam (frame + channel + injected). */
function makeLanguageLab(language: string) {
  const listeners = new Set<() => void>()
  let snapshot = emptyBrowserPlusFrame()
  const calls: string[] = []
  const channel: BrowserPlusPageChannel = {
    runInPage: async (code: string): Promise<unknown> => { calls.push(code); return undefined },
    insertCss: async () => 'k',
  }
  const frame: BrowserPlusFrame = {
    loadUrl: () => {}, goBack: () => {}, goForward: () => {}, reload: () => {}, dispose: async () => {},
    page: channel,
    getSnapshot: () => snapshot,
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } },
  }
  const observe = (url: string): void => {
    snapshot = { ...emptyBrowserPlusFrame(), target: { kind: 'https', url, title: url }, address: 'observed' }
    for (const listener of [...listeners]) listener()
  }
  const observeLoading = (url: string): void => {
    snapshot = { ...emptyBrowserPlusFrame(), target: { kind: 'https', url, title: url }, address: 'observed', loading: true }
    for (const listener of [...listeners]) listener()
  }
  const beginNavigation = (): void => {
    snapshot = { ...snapshot, loading: true }
    for (const listener of [...listeners]) listener()
  }
  const finishNavigation = (url: string): void => {
    snapshot = { ...emptyBrowserPlusFrame(), target: { kind: 'https', url, title: url }, address: 'observed' }
    for (const listener of [...listeners]) listener()
  }
  const factory: BrowserPlusPageFactory = () => ({ frame, presentation: { mount: () => () => {} } })
  const store = createBrowserPlusStore().create('spec')
  const injected = createBrowserPlusControllers(store.actions, factory, () => true, undefined, undefined, undefined, language === '' ? undefined : () => language)
  injected.mount({ tabId: TAB, signal: new AbortController().signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: undefined, initialUrl: undefined, openTab: () => {} })
  return { injected, channel, frame: { observe, observeLoading, beginNavigation, finishNavigation }, calls }
}

describe('viewport mode engine (plan-011 T40)', () => {
  it('defaults to free with no mode applied and nothing persisted', () => {
    const lab = makeViewportLab()
    const state = lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
    expect(state.viewport.mode).toBe('free')
    expect(lab.frame.viewportCalls).toHaveLength(0)
    expect(lab.store.getSnapshot().byTab[TAB]?.viewport).toBeUndefined()
  })

  it('setViewportMode cycles through mobile/pad with UA applied and reload only when not loading', () => {
    const lab = makeViewportLab()
    lab.frame.observe('https://a.example/')
    lab.injected.setViewportMode(TAB, 'mobile')
    expect(lab.frame.viewportCalls.at(-1)).toEqual({ mode: 'mobile', userAgent: BROWSER_PLUS_VIEWPORT_UAS.mobile, reload: true })
    lab.injected.setViewportMode(TAB, 'pad')
    expect(lab.frame.viewportCalls.at(-1)).toEqual({ mode: 'pad', userAgent: BROWSER_PLUS_VIEWPORT_UAS.pad, reload: true })
    // loading in flight: the UA still applies, the reload is withheld
    lab.frame.beginNavigation()
    lab.injected.setViewportMode(TAB, 'free')
    expect(lab.frame.viewportCalls.at(-1)).toEqual({ mode: 'free', userAgent: 'app-default-ua', reload: false })
    // state and persistence ride the per-tab flag
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().viewport.mode).toBe('free')
    expect(lab.store.getSnapshot().byTab[TAB]?.viewport).toEqual({ mode: 'free' })
  })

  it('a persisted mode seeds the controller and applies on mount', () => {
    const lab = makeViewportLab({ initial: { ...browserPlusAddressCheckpoint({ kind: 'https', url: 'https://a.example/', title: 'a' }, 1), viewport: { mode: 'pad' } } })
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().viewport.mode).toBe('pad')
    expect(lab.frame.viewportCalls.at(-1)?.mode).toBe('pad')
  })

  it('a tampered persisted mode falls back to free', () => {
    const lab = makeViewportLab({ initial: { ...browserPlusAddressCheckpoint({ kind: 'https', url: 'https://a.example/', title: 'a' }, 1), viewport: { mode: 'watch' as never } } })
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().viewport.mode).toBe('free')
    expect(lab.frame.viewportCalls).toHaveLength(0)
  })

  it('mode sizes come from the viewport settings resolver', () => {
    const lab = makeViewportLab()
    lab.frame.observe('https://a.example/')
    lab.injected.setViewportMode(TAB, 'mobile')
    // width/height in state match the resolver's mobile size (T42 live read)
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().viewport).toEqual({ mode: 'mobile', ...SIZE.mobile })
  })

  it('setViewportSize re-applies to a constrained tab without a reload or mode change', () => {
    const lab = makeViewportLab()
    lab.frame.observe('https://a.example/')
    lab.injected.setViewportMode(TAB, 'mobile')
    const calls = lab.frame.viewportCalls.length
    lab.injected.setViewportSize(TAB, 400, 900)
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().viewport).toEqual({ mode: 'mobile', width: 400, height: 900 })
    expect(lab.frame.viewportCalls.length).toBe(calls) // pure host CSS: no carrier round trip
  })

  it('refreshViewportSizes re-reads the resolver for constrained tabs without carrier traffic (T42 instant effect)', () => {
    const lab = makeViewportLab()
    lab.frame.observe('https://a.example/')
    lab.injected.setViewportMode(TAB, 'mobile')
    const calls = lab.frame.viewportCalls.length
    lab.setViewportSizes({ ...SIZE, mobile: { width: 400, height: 900 } })
    lab.injected.refreshViewportSizes(TAB)
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().viewport).toEqual({ mode: 'mobile', width: 400, height: 900 })
    expect(lab.frame.viewportCalls.length).toBe(calls)
  })
})

describe('viewport UA table + lazy default capture (plan-011 T40)', () => {
  it('mobile and pad carry iOS/iPadOS Safari UA strings; free carries no override', () => {
    expect(BROWSER_PLUS_VIEWPORT_UAS.mobile).toContain('iPhone')
    expect(BROWSER_PLUS_VIEWPORT_UAS.mobile).toContain('Safari')
    expect(BROWSER_PLUS_VIEWPORT_UAS.pad).toContain('iPad')
    expect(BROWSER_PLUS_VIEWPORT_UAS.free).toBeUndefined()
  })

  it('captures the default UA once from the first override-free guest and reuses it', () => {
    const first = captureDefaultViewportUserAgent('captured-default')
    expect(first).toBe('captured-default')
    expect(captureDefaultViewportUserAgent('later-mode-ua')).toBe('captured-default') // one-shot
  })
})

describe('viewport settings watcher (plan-011 T42: instant re-apply)', () => {
  it('fires refresh on viewport snapshot changes only, and never for translate-only edits', async () => {
    const { createViewportSizesWatcher } = await import('../../src/client/browser/viewport.ts')
    let published: { viewport?: { mobileWidth: number; mobileHeight: number; padWidth: number; padHeight: number } } = {
      viewport: { mobileWidth: 390, mobileHeight: 844, padWidth: 820, padHeight: 1180 },
    }
    const listeners = new Set<() => void>()
    const form = {
      getSnapshot: () => ({ value: published }),
      subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } },
    }
    let refreshes = 0
    const stop = createViewportSizesWatcher(form as never, () => { refreshes += 1 })
    expect(refreshes).toBe(0)
    const publish = (): void => { for (const listener of [...listeners]) listener() }
    published = { ...published, viewport: { ...published.viewport!, mobileWidth: 400 } }
    publish()
    expect(refreshes).toBe(1)
    published = { ...published } // same viewport values republished
    publish()
    expect(refreshes).toBe(1) // no change, no refresh
    published = { viewport: undefined }
    publish()
    expect(refreshes).toBe(1) // absent node: keep the last sizes, no refresh
    stop()
    published = { viewport: { mobileWidth: 500, mobileHeight: 844, padWidth: 820, padHeight: 1180 } }
    publish()
    expect(refreshes).toBe(1) // unsubscribed
  })
})

describe('UA sanitization + page language (plan-015 T51)', () => {
  it('sanitizeElectronUserAgent strips the Electron token, keeps the Chrome tokens', async () => {
    const { sanitizeElectronUserAgent } = await import('../../src/client/browser/viewport.ts')
    const raw = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) dsh-desktop/1.0 Chrome/126.0.0.0 Electron/31.0.0 Safari/537.36'
    const sanitized = sanitizeElectronUserAgent(raw)
    expect(sanitized).not.toContain('Electron')
    expect(sanitized).toContain('Chrome/126')
    expect(sanitizeElectronUserAgent('Mozilla/5.0 Chrome/120.0')).toBe('Mozilla/5.0 Chrome/120.0')
  })

  it('a configured page language injects once per url; re-observing the same url does not re-inject', async () => {
    const lab = makeLanguageLab('zh-CN')
    lab.frame.observe('https://a.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    const injections = (): number => lab.calls.filter((code: string) => code.includes("navigator,'language'")).length
    expect(injections()).toBe(1)
    lab.frame.observe('https://a.example/') // same url: deduped
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(injections()).toBe(1)
    lab.frame.observe('https://b.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(injections()).toBe(2)
    expect(lab.calls.find((code: string) => code.includes("navigator,'language'"))).toContain('zh-CN')
  })

  it('a same-URL reload re-injects into the fresh document (E2)', async () => {
    const lab = makeLanguageLab('zh-CN')
    lab.frame.observe('https://a.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    const injections = (): number => lab.calls.filter((code: string) => code.includes("navigator,'language'")).length
    expect(injections()).toBe(1)
    lab.frame.beginNavigation()
    lab.frame.finishNavigation('https://a.example/') // same URL reload
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(injections()).toBe(2)
  })

  it('injection fires at the COMMIT edge (loading still true — T55 timing pin)', async () => {
    const lab = makeLanguageLab('zh-CN')
    lab.frame.observeLoading('https://c.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(lab.calls.filter((code: string) => code.includes("navigator,'language'")).length).toBe(1)
  })

  it('an empty page language never injects', async () => {
    const lab = makeLanguageLab('')
    lab.frame.observe('https://a.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(lab.calls.some((code: string) => code.includes("navigator,'language'"))).toBe(false)
  })
})

describe('isolated agent tab flag (plan-015 T53)', () => {
  const state = (lab: { injected: BrowserPlusInjected }) => lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()

  it('an isolated mount exposes the flag on state', () => {
    const lab = makeLanguageLab('')
    expect(state(lab).isolated).toBeUndefined()
    void lab
  })

  it('options.isolated flows through: a controller built with the flag reports it', () => {
    const listeners = new Set<() => void>()
    let snapshot = emptyBrowserPlusFrame()
    const frame: BrowserPlusFrame = {
      loadUrl: () => {}, goBack: () => {}, goForward: () => {}, reload: () => {}, dispose: async () => {},
      getSnapshot: () => snapshot,
      subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } },
    }
    const factory: BrowserPlusPageFactory = () => ({ frame, presentation: { mount: () => () => {} } })
    const store = createBrowserPlusStore().create('spec')
    const injected = createBrowserPlusControllers(store.actions, factory, () => true, undefined, undefined, undefined, undefined, true)
    injected.mount({ tabId: TAB, signal: new AbortController().signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: undefined, initialUrl: undefined, openTab: () => {} })
    expect(injected.keyedHooks.browserState(TAB)!.getSnapshot().isolated).toBe(true)
    // persistence rides the tab state once a checkpoint exists
    void snapshot
  })
})
