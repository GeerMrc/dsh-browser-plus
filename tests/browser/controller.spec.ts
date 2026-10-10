// Controller semantics (plan R1/R3): address failure snapshot contract,
// restore-vs-start behavior, and controller-pool lifecycle.
import { describe, expect, it, vi } from 'vitest'
import type { TabId } from '@deepseek-ai/dsh-client-ui-dockkit'
import { createBrowserPlusControllers } from '../../src/client/browser/controller.ts'
import { emptyBrowserPlusFrame, type BrowserPlusFrame } from '../../src/client/browser/frame.ts'
import type { BrowserPlusPage, BrowserPlusPageFactory } from '../../src/client/browser/page.ts'
import { browserPlusAddressCheckpoint, type BrowserPlusTabState } from '../../src/client/browser/persistence.ts'
import { createBrowserPlusStore } from '../../src/client/browser/store.ts'

function makeFrame(): BrowserPlusFrame & { calls: string[] } {
  const calls: string[] = []
  let snapshot = emptyBrowserPlusFrame()
  const listeners = new Set<() => void>()
  return {
    calls,
    loadUrl: (target) => { calls.push(`load:${target.url}`); snapshot = { ...snapshot, target, address: 'observed', loading: true } },
    goBack: () => { calls.push('back') },
    goForward: () => { calls.push('forward') },
    reload: () => { calls.push('reload') },
    dispose: async () => { calls.push('dispose') },
    getSnapshot: () => snapshot,
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } },
  }
}

function makePageFactory(): BrowserPlusPageFactory & { frames: ReturnType<typeof makeFrame>[] } {
  const frames: ReturnType<typeof makeFrame>[] = []
  const factory = (): BrowserPlusPage => {
    const frame = makeFrame()
    frames.push(frame)
    return { frame, presentation: { mount: () => () => {} } }
  }
  return Object.assign(factory, { frames })
}

const TAB = 'tab-x' as TabId

describe('BrowserPlusController address-failure semantics (R1)', () => {
  it('invalid input sets addressFailure, issues no request, and never calls frame.loadUrl', () => {
    const factory = makePageFactory()
    const store = createBrowserPlusStore().create('spec')
    const injected = createBrowserPlusControllers(store.actions, factory, () => true)
    const hide = injected.mount({ tabId: TAB, signal: new AbortController().signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: undefined, initialUrl: undefined, openTab: () => {} })
    hide()
    injected.loadUrl(TAB, 'ftp://example.com')
    const state = injected.keyedHooks.browserState(TAB)!.getSnapshot()
    expect(state.addressFailure).toBe('protocol')
    expect(factory.frames[0].calls).toEqual([]) // no navigation issued
  })

  it('a subsequent valid command clears the failure and increments addressRevision', () => {
    const factory = makePageFactory()
    const store = createBrowserPlusStore().create('spec')
    const injected = createBrowserPlusControllers(store.actions, factory, () => true)
    injected.mount({ tabId: TAB, signal: new AbortController().signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: undefined, initialUrl: undefined, openTab: () => {} })
    injected.loadUrl(TAB, 'ftp://x')
    const before = injected.keyedHooks.browserState(TAB)!.getSnapshot()
    injected.loadUrl(TAB, 'example.com')
    const after = injected.keyedHooks.browserState(TAB)!.getSnapshot()
    expect(before.addressFailure).toBe('protocol')
    expect(after.addressFailure).toBeUndefined()
    expect(after.addressRevision).toBe(before.addressRevision + 1)
    expect(factory.frames[0].calls).toEqual(['load:https://example.com/'])
  })
})

describe('restore vs start semantics (R2)', () => {
  it('a saved checkpoint alone never starts a page; restore() loads it explicitly', () => {
    const factory = makePageFactory()
    const store = createBrowserPlusStore().create('spec')
    const initial: BrowserPlusTabState = browserPlusAddressCheckpoint({ kind: 'https', url: 'https://saved.example/', title: 'saved.example' }, 1)
    const injected = createBrowserPlusControllers(store.actions, factory, () => true)
    injected.mount({ tabId: TAB, signal: new AbortController().signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial, initialUrl: undefined, openTab: () => {} })
    expect(factory.frames[0].calls).toEqual([]) // not auto-loaded
    expect(injected.keyedHooks.browserState(TAB)!.getSnapshot().restoreTarget?.url).toBe('https://saved.example/')
    injected.restore(TAB)
    expect(factory.frames[0].calls).toEqual(['load:https://saved.example/'])
  })

  it('initialUrl loads once on mount (start consumes it)', () => {
    const factory = makePageFactory()
    const store = createBrowserPlusStore().create('spec')
    const injected = createBrowserPlusControllers(store.actions, factory, () => true)
    injected.mount({ tabId: TAB, signal: new AbortController().signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: undefined, initialUrl: 'https://start.example', openTab: () => {} })
    expect(factory.frames[0].calls).toEqual(['load:https://start.example/'])
  })
})

describe('context menu channel (T21)', () => {
  it('page contextMenu callbacks fan out to onContextMenu listeners; unsubscribe stops delivery', async () => {
    const store = createBrowserPlusStore().create('spec')
    const captured: { contextMenu: (point: { x: number; y: number }) => void }[] = []
    const captureFactory: BrowserPlusPageFactory = (options) => {
      captured.push({ contextMenu: options.contextMenu })
      return { frame: makeFrame(), presentation: { mount: () => () => {} } }
    }
    const controllers = createBrowserPlusControllers(store.actions, captureFactory, () => true)
    controllers.mount({ tabId: TAB, signal: new AbortController().signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: undefined, initialUrl: undefined, openTab: () => {} })
    const first: { x: number; y: number }[] = []
    const second: { x: number; y: number }[] = []
    const offFirst = controllers.onContextMenu(TAB, (point) => { first.push(point) })
    controllers.onContextMenu(TAB, (point) => { second.push(point) })
    captured[0].contextMenu({ x: 5, y: 6 })
    expect(first).toEqual([{ x: 5, y: 6 }])
    expect(second).toEqual([{ x: 5, y: 6 }])
    offFirst()
    captured[0].contextMenu({ x: 7, y: 8 })
    expect(first).toHaveLength(1)
    expect(second).toEqual([{ x: 5, y: 6 }, { x: 7, y: 8 }])
    // unknown tabs subscribe as no-ops instead of throwing
    expect(() => controllers.onContextMenu('tab-absent' as TabId, () => {})).not.toThrow()
    await controllers.dispose()
  })
})

describe('controller pool lifecycle (R3)', () => {
  it('remount with a new signal disposes the old controller; layout removal forgets persistence', async () => {
    const factory = makePageFactory()
    const store = createBrowserPlusStore().create('spec')
    const open = vi.fn(() => true)
    const injected = createBrowserPlusControllers(store.actions, factory, open)
    const ac1 = new AbortController()
    injected.mount({ tabId: TAB, signal: ac1.signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: undefined, initialUrl: 'https://a.example', openTab: () => {} })
    const ac2 = new AbortController()
    const saved = browserPlusAddressCheckpoint({ kind: 'https', url: 'https://saved.example/', title: 'saved.example' }, 1)
    injected.mount({ tabId: TAB, signal: ac2.signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: saved, initialUrl: undefined, openTab: () => {} })
    expect(factory.frames[0].calls).toContain('dispose') // old occurrence disposed
    expect(store.getSnapshot().byTab[TAB]).toBeDefined() // publishSaved wrote the checkpoint on mount
    // abort (tab closed) with layout membership still open -> persistence kept
    ac2.abort()
    await Promise.resolve()
    expect(store.getSnapshot().byTab[TAB]).toBeDefined()
    // abort after layout removal -> forget
    open.mockReturnValue(false)
    const ac3 = new AbortController()
    injected.mount({ tabId: TAB, signal: ac3.signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: undefined, initialUrl: undefined, openTab: () => {} })
    ac3.abort()
    expect(store.getSnapshot().byTab[TAB]).toBeUndefined()
    await injected.dispose()
  })

  it('dispose() joins all pending disposals exactly once', async () => {
    const factory = makePageFactory()
    const store = createBrowserPlusStore().create('spec')
    const injected = createBrowserPlusControllers(store.actions, factory, () => true)
    const ac = new AbortController()
    injected.mount({ tabId: TAB, signal: ac.signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: undefined, initialUrl: undefined, openTab: () => {} })
    const other = new AbortController()
    injected.mount({ tabId: 'tab-y' as TabId, signal: other.signal, viewportId: 'v2', applicationOrigin: 'https://app.example', initial: undefined, initialUrl: undefined, openTab: () => {} })
    await Promise.all([injected.dispose(), injected.dispose()])
    const disposes = factory.frames.flatMap(f => f.calls.filter(c => c === 'dispose'))
    expect(disposes).toHaveLength(2)
  })
})

// ---- T33: per-tab translation state and trigger chain ----
import { BROWSER_PLUS_PAGE_SCRIPT } from '../../src/client/translate/page-script.ts'
import type { BrowserPlusTranslateFaceLike } from '../../src/client/translate/engine.ts'
import type { BrowserPlusPageChannel } from '../../src/client/browser/frame.ts'

type TranslateLabStore = ReturnType<ReturnType<typeof createBrowserPlusStore>['create']>

interface TranslateLab {
  readonly injected: ReturnType<typeof createBrowserPlusControllers>
  readonly channel: { calls: string[] }
  readonly frame: ReturnType<typeof makeFrame> & { observe(url: string): void; beginNavigation(): void; finishNavigation(url: string): void; failLoad(): void }
  readonly store: TranslateLabStore
  setFace(face: BrowserPlusTranslateFaceLike | undefined): void
  setSettings(settings: Record<string, unknown>): void
}

function makeTranslateLab(overrides: { readonly initial?: BrowserPlusTabState; readonly pages?: number } = {}): TranslateLab {
  const calls: string[] = []
  const pages = overrides.pages ?? 1
  let extractCalls = 0
  const channel: BrowserPlusPageChannel = {
    runInPage: async (code: string): Promise<unknown> => {
      calls.push(code)
      if (code === BROWSER_PLUS_PAGE_SCRIPT) {
        extractCalls = 0
        return undefined
      }
      if (code.includes('.extract(')) {
        extractCalls += 1
        if (extractCalls > pages) return { nodes: [], done: true }
        return { nodes: [{ id: extractCalls, text: `hello-${String(extractCalls)}` }], done: extractCalls === pages }
      }
      if (code.includes('.apply(')) return { applied: 1 }
      return undefined
    },
    insertCss: async () => 'k',
  }
  const frame = makeFrame() as ReturnType<typeof makeFrame> & { observe(url: string): void; beginNavigation(): void; finishNavigation(url: string): void; failLoad(): void; emitChange(): void }
  const listeners = new Set<() => void>()
  let snapshot = emptyBrowserPlusFrame()
  Object.assign(frame, {
    page: channel,
    getSnapshot: () => snapshot,
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } },
    observe: (url: string) => {
      snapshot = { ...emptyBrowserPlusFrame(), target: { kind: 'https', url, title: url }, address: 'observed' }
      persist?.(browserPlusAddressCheckpoint({ kind: 'https', url, title: url }, 1))
      for (const listener of [...listeners]) listener()
    },
    beginNavigation: () => {
      // A reload keeps the same URL and address: only loading leaves false.
      snapshot = { ...snapshot, loading: true }
      for (const listener of [...listeners]) listener()
    },
    finishNavigation: (url: string) => {
      snapshot = { ...emptyBrowserPlusFrame(), target: { kind: 'https', url, title: url }, address: 'observed' }
      persist?.(browserPlusAddressCheckpoint({ kind: 'https', url, title: url }, 1))
      for (const listener of [...listeners]) listener()
    },
    failLoad: () => {
      snapshot = { ...snapshot, loading: false, error: { code: -3, description: 'ERR_ABORTED' } }
      for (const listener of [...listeners]) listener()
    },
  })
  let persist: ((state: BrowserPlusTabState) => void) | undefined
  const factory: BrowserPlusPageFactory = (options) => {
    persist = options.persist
    return { frame: frame as unknown as BrowserPlusFrame, presentation: { mount: () => () => {} } }
  }
  const store = createBrowserPlusStore().create('spec')
  let face: BrowserPlusTranslateFaceLike | undefined = {
    translate: async () => ({ ok: true, value: { translations: ['你好'], provider: 'google-free' } }),
  }
  let settings: Record<string, unknown> = { enabled: true, mode: 'fulltext', target: 'zh-CN', provider: 'google-free' }
  const injected = createBrowserPlusControllers(store.actions, factory, () => true, {
    face: () => face,
    settings: () => settings as never,
  })
  injected.mount({ tabId: TAB, signal: new AbortController().signal, viewportId: 'v', applicationOrigin: 'https://app.example',
    initial: overrides.initial, initialUrl: undefined, openTab: () => {} })
  return {
    injected,
    channel: { calls },
    frame,
    store,
    setFace: next => { face = next },
    setSettings: next => { settings = next },
  }
}

describe('per-tab translation state machine (T33)', () => {
  it('off -> running -> done with the persisted flag switched on', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://page.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    lab.injected.toggleTranslate(TAB)
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().translation.status).toBe('running')
    await new Promise(resolve => setTimeout(resolve, 0))
    const state = lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
    expect(state.translation.status).toBe('done')
    expect(state.translation.mode).toBe('fulltext')
    expect(lab.store.getSnapshot().byTab[TAB]!.translate).toEqual({ enabled: true, mode: 'fulltext' })
  })

  it('done -> toggle -> reload restores the pristine page with the flag switched off', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://page.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    lab.injected.toggleTranslate(TAB)
    await new Promise(resolve => setTimeout(resolve, 0))
    const revision = lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().addressRevision
    lab.injected.toggleTranslate(TAB)
    await new Promise(resolve => setTimeout(resolve, 0))
    const state = lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
    expect(state.translation.status).toBe('off')
    expect(lab.frame.calls).toContain('reload')
    expect(state.addressRevision).toBe(revision) // direct reload: the address draft survives
    expect(lab.store.getSnapshot().byTab[TAB]!.translate).toEqual({ enabled: false, mode: 'fulltext' })
  })

  it('running -> toggle -> cancelled -> off', async () => {
    const lab = makeTranslateLab()
    let release: (() => void) | undefined
    lab.setFace({
      translate: () => new Promise(resolve => {
        release = () => resolve({ ok: true, value: { translations: ['你'], provider: 'google-free' } })
      }),
    })
    lab.injected.toggleTranslate(TAB)
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().translation.status).toBe('running')
    lab.injected.toggleTranslate(TAB)
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().translation.status).toBe('off')
    release?.()
    await new Promise(resolve => setTimeout(resolve, 0))
    // Tail: the cancel settled at the engine's loop-head abort check before
    // the face was ever reached, so the late release resolves nothing.
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().translation.status).toBe('off')
  })

  it('navigating to a new url auto-retranslates an enabled tab', async () => {
    const lab = makeTranslateLab()
    lab.injected.toggleTranslate(TAB)
    await new Promise(resolve => setTimeout(resolve, 0))
    const runsBefore = lab.channel.calls.filter(code => code.includes('.extract(')).length
    lab.frame.observe('https://next.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    const state = lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
    expect(state.translation.status).toBe('done')
    expect(lab.channel.calls.filter(code => code.includes('.extract(')).length).toBe(runsBefore + 1)
  })

  it('a disabled setting makes the toggle a no-op', async () => {
    const lab = makeTranslateLab()
    lab.setSettings({ enabled: false, mode: 'fulltext', target: 'zh-CN', provider: 'google-free' })
    lab.injected.toggleTranslate(TAB)
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().translation.status).toBe('off')
    expect(lab.channel.calls).toHaveLength(0)
  })

  it('a persisted enabled flag survives restart and auto-translates after restore-load', async () => {
    const initial: BrowserPlusTabState = {
      ...browserPlusAddressCheckpoint({ kind: 'https', url: 'https://saved.example/', title: 'saved.example' }, 1),
      translate: { enabled: true, mode: 'bilingual' },
    }
    const lab = makeTranslateLab({ initial })
    const seeded = lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
    expect(seeded.translation.mode).toBe('bilingual')
    expect(seeded.translation.status).toBe('off')
    lab.frame.observe('https://saved.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    const state = lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
    expect(state.translation.status).toBe('done')
    expect(state.translation.mode).toBe('bilingual')
    expect(lab.channel.calls.some(code => code.includes('apply("bilingual"'))).toBe(true)
  })

  it('without a page channel the toggle degrades to a classified error, never a crash', async () => {
    const frame = makeFrame()
    const factory: BrowserPlusPageFactory = () => ({ frame, presentation: { mount: () => () => {} } })
    const store = createBrowserPlusStore().create('spec')
    const injected = createBrowserPlusControllers(store.actions, factory, () => true, {
      face: () => ({ translate: async () => ({ ok: true, value: { translations: ['x'], provider: 'google-free' } }) }),
      settings: () => ({ enabled: true, mode: 'fulltext', target: 'zh-CN', provider: 'google-free' }) as never,
    })
    injected.mount({ tabId: TAB, signal: new AbortController().signal, viewportId: 'v', applicationOrigin: 'https://app.example', initial: undefined, initialUrl: undefined, openTab: () => {} })
    injected.toggleTranslate(TAB)
    await new Promise(resolve => setTimeout(resolve, 0))
    const state = injected.keyedHooks.browserState(TAB)!.getSnapshot()
    expect(state.translation.status).toBe('off')
    expect(state.translation.error?.code).toBe('browserPlusTranslate/engine-page')
  })
})

describe('D-5 clearance (stage-5): persisted mode is clamped before it can reach page code strings', () => {
  it('a tampered persisted mode falls back to fulltext and drops the enable flag', () => {
    const initial: BrowserPlusTabState = {
      ...browserPlusAddressCheckpoint({ kind: 'https', url: 'https://saved.example/', title: 'saved.example' }, 1),
      translate: { enabled: true, mode: "x'); evil(); ('" as never },
    }
    const lab = makeTranslateLab({ initial })
    const seeded = lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
    expect(seeded.translation.mode).toBe('fulltext')
    // the tainted flag never auto-triggers a run
    lab.frame.observe('https://saved.example/')
    expect(lab.channel.calls).toHaveLength(0)
  })
})

describe('reload freshness invalidation (T39: same-URL reload re-syncs state)', () => {
  it('a same-URL reload invalidates done state and auto-retranslates on the new document', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://page.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    lab.injected.toggleTranslate(TAB)
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().translation.status).toBe('done')
    const runsAfterFirst = lab.channel.calls.filter(code => code.includes('.extract(')).length
    expect(runsAfterFirst).toBe(1)
    // Reload: the loading edge alone must NOT trigger extract on the old document…
    lab.frame.beginNavigation()
    const statusDuringLoading = lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().translation.status
    const extractAfterEdge = lab.channel.calls.filter(code => code.includes('.extract(')).length
    expect(statusDuringLoading).toBe('off')
    expect(extractAfterEdge).toBe(1)
    // …and the fresh document retranslates through the auto path
    lab.frame.finishNavigation('https://page.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    const state = lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
    expect(statusDuringLoading).toBe('off')
    expect(extractAfterEdge).toBe(1)
    expect(lab.channel.calls.filter(code => code.includes('.extract(')).length).toBe(2)
    expect(state.translation.status).toBe('done')
  })

  it('a persisted-enabled tab with the setting disabled resets to off without auto-rerunning on reload', async () => {
    const initial: BrowserPlusTabState = {
      ...browserPlusAddressCheckpoint({ kind: 'https', url: 'https://saved.example/', title: 'saved.example' }, 1),
      translate: { enabled: true, mode: 'fulltext' },
    }
    const lab = makeTranslateLab({ initial })
    lab.frame.observe('https://saved.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().translation.status).toBe('done')
    // The user disables translation in settings after the page was translated.
    lab.setSettings({ enabled: false, mode: 'fulltext', target: 'zh-CN', provider: 'google-free' })
    lab.frame.beginNavigation()
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().translation.status).toBe('off')
    lab.frame.finishNavigation('https://saved.example/')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(lab.injected.keyedHooks.browserState(TAB)!.getSnapshot().translation.status).toBe('off')
    expect(lab.channel.calls.filter(code => code.includes('.extract(')).length).toBe(1)
  })
})

describe('translation run stability (plan-009 T49: navigation cancels in-flight runs; settles converge by source)', () => {
  const state = (lab: TranslateLab) => lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
  const settleAll = async (): Promise<void> => { for (let i = 0; i < 5; i++) await Promise.resolve() }

  it('an orphaned run settling AFTER the fresh load edge still retranslates (document destroyed mid-run)', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://a.example/')
    let calls = 0
    let rejectFace!: (error: Error) => void
    let releaseFace!: (value: { ok: true; value: { translations: string[]; provider: 'google-free' } }) => void
    lab.setFace({
      translate: () => {
        calls += 1
        return new Promise((resolve, reject) => { releaseFace = resolve; rejectFace = reject })
      },
    })
    lab.injected.toggleTranslate(TAB)
    await settleAll() // park the run AT the pending face call (past the loop-head abort check)
    expect(state(lab).translation.status).toBe('running')
    // Same-URL reload: the fresh document's load edge passes while the run is
    // still in flight, then the orphaned run rejects against the destroyed
    // guest (executeJavaScript on a dead document) — the RC-1 ordering.
    lab.frame.beginNavigation()
    lab.frame.finishNavigation('https://a.example/')
    expect(state(lab).translation.status).toBe('running')
    rejectFace(new Error('document destroyed'))
    await settleAll()
    // The error settle carries the navigation marker: one settle-time
    // retrigger starts a fresh run against the new document.
    expect(calls).toBe(2)
    releaseFace({ ok: true, value: { translations: ['你好'], provider: 'google-free' as const } })
    await settleAll()
    expect(state(lab).translation.status).toBe('done')
  })

  it('a manual cancel converges the flag: a later navigation never auto-retranslates the stopped tab', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://a.example/')
    let calls = 0
    let rejectFace!: (error: Error) => void
    lab.setFace({
      translate: () => {
        calls += 1
        return new Promise((_resolve, reject) => { rejectFace = reject })
      },
    })
    lab.injected.toggleTranslate(TAB)
    await settleAll()
    lab.injected.toggleTranslate(TAB) // ⌘⌥T while running: the user stops this tab
    rejectFace(new Error('aborted'))
    await settleAll()
    expect(state(lab).translation.status).toBe('off')
    lab.frame.beginNavigation()
    lab.frame.finishNavigation('https://a.example/')
    await settleAll()
    expect(calls).toBe(1) // no second run: the tab the user stopped stays stopped
    expect(state(lab).translation.status).toBe('off')
  })

  it('a navigation cancel settles as cancelled and the settle-time retrigger restarts the run on the new document', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://a.example/')
    let calls = 0
    lab.setFace({
      translate: (_request, signal) => {
        calls += 1
        return new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => { reject(new Error('aborted')) }, { once: true })
        })
      },
    })
    lab.injected.toggleTranslate(TAB)
    await settleAll() // park at the pending (abort-honoring) face call
    // beginNavigation aborts the in-flight run; the rejection settles after
    // the load edge has already passed (blocked on running).
    lab.frame.beginNavigation()
    lab.frame.finishNavigation('https://a.example/')
    await settleAll()
    expect(calls).toBe(2) // cancelled settle + nav marker -> one immediate retrigger
    expect(state(lab).translation.status).toBe('running')
    // the load-bearing manual gate: a NAVIGATION cancel never reloads — the
    // pending fresh document already IS the restore (T54 manual-gate analog)
    expect(lab.frame.calls).not.toContain('reload')
  })

  it('a user cancel followed by a navigation before settle keeps user precedence (no retrigger)', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://a.example/')
    let calls = 0
    let rejectFace!: (error: Error) => void
    lab.setFace({
      translate: () => {
        calls += 1
        return new Promise((_resolve, reject) => { rejectFace = reject })
      },
    })
    lab.injected.toggleTranslate(TAB)
    await settleAll()
    lab.injected.toggleTranslate(TAB) // user stops first...
    lab.frame.beginNavigation() // ...then a navigation arrives before the settle
    rejectFace(new Error('aborted'))
    await settleAll()
    lab.frame.finishNavigation('https://a.example/')
    await settleAll()
    expect(calls).toBe(1)
    expect(state(lab).translation.status).toBe('off')
  })

  it('a non-navigation error settle never retranslates by itself (no retry loop on persistent failures)', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://a.example/')
    let calls = 0
    lab.setFace({
      translate: async () => {
        calls += 1
        return { ok: false, error: { code: 'browserPlusTranslate/rate-limited', message: 'slow down' } }
      },
    })
    lab.injected.toggleTranslate(TAB)
    await settleAll()
    expect(calls).toBe(1) // settle-time retrigger is navigation-gated only
    const translation = state(lab).translation
    expect(translation.status).toBe('off')
    expect(translation.error?.code).toBe('browserPlusTranslate/rate-limited')
  })
})

describe('manual cancel restores applied pages (plan-009 T50)', () => {
  const state = (lab: TranslateLab) => lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
  const settleAll = async (): Promise<void> => { for (let i = 0; i < 5; i++) await Promise.resolve() }

  it('cancelling after pages were applied reverts them and keeps the tab stopped', async () => {
    const lab = makeTranslateLab({ pages: 2 })
    lab.frame.observe('https://a.example/')
    let calls = 0
    let rejectSecond!: (error: Error) => void
    lab.setFace({
      translate: () => {
        calls += 1
        if (calls === 1) return Promise.resolve({ ok: true, value: { translations: ['你好-1'], provider: 'google-free' } })
        return new Promise((_resolve, reject) => { rejectSecond = reject })
      },
    })
    lab.injected.toggleTranslate(TAB)
    await settleAll() // page 1 applied; the run parks on the second face call
    lab.injected.toggleTranslate(TAB) // the user stops mid-run
    rejectSecond(new Error('aborted'))
    await settleAll()
    expect(lab.frame.calls).toContain('reload') // the applied pages revert via a fresh document
    const translation = state(lab).translation
    expect(translation.status).toBe('off')
    lab.frame.beginNavigation()
    lab.frame.finishNavigation('https://a.example/')
    await settleAll()
    expect(calls).toBe(2) // restored and stopped: no third run
    expect(state(lab).translation.status).toBe('off')
  })

  it('cancelling before anything applied never reloads', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://a.example/')
    let rejectFirst!: (error: Error) => void
    lab.setFace({
      translate: () => new Promise((_resolve, reject) => { rejectFirst = reject }),
    })
    lab.injected.toggleTranslate(TAB)
    await settleAll()
    lab.injected.toggleTranslate(TAB)
    rejectFirst(new Error('aborted'))
    await settleAll()
    expect(lab.frame.calls).not.toContain('reload')
    expect(state(lab).translation.status).toBe('off')
  })
})


describe('multi-tab isolation contract (plan-009 T52: one tab\'s translation never touches another)', () => {
  interface TabLab {
    readonly injected: ReturnType<typeof createBrowserPlusControllers>
    readonly frames: { observe(url: string): void; beginNavigation(): void; finishNavigation(url: string): void }[]
    readonly extracts: () => number[]
  }

  /** Two tabs on ONE injected registry, each with its own frame and channel. */
  const makeTwoTabLab = (): TabLab => {
    const frames: Array<ReturnType<typeof makeFrame> & { observe(url: string): void; beginNavigation(): void; finishNavigation(url: string): void }> = []
    const extractCounts: number[] = []
    const factories: BrowserPlusPageFactory[] = []
    for (let index = 0; index < 2; index++) {
      const listeners = new Set<() => void>()
      let snapshot = emptyBrowserPlusFrame()
      let extracts = 0
      let persist: ((state: BrowserPlusTabState) => void) | undefined
      const base = makeFrame()
      const frame = Object.assign(base, {
        page: {
          runInPage: async (code: string): Promise<unknown> => {
            if (code === BROWSER_PLUS_PAGE_SCRIPT) { extracts = 0; return undefined }
            if (code.includes('.extract(')) {
              extracts += 1
              extractCounts[index] = extracts
              return { nodes: [{ id: extracts, text: 'hello' }], done: true }
            }
            if (code.includes('.apply(')) return { applied: 1 }
            return undefined
          },
          insertCss: async () => 'k',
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
        finishNavigation: (url: string) => {
          snapshot = { ...emptyBrowserPlusFrame(), target: { kind: 'https', url, title: url }, address: 'observed' }
          persist?.(browserPlusAddressCheckpoint({ kind: 'https', url, title: url }, 1))
          for (const listener of [...listeners]) listener()
        },
      })
      frames.push(frame)
      factories.push(options => {
        persist = options.persist
        return { frame: frame as unknown as BrowserPlusFrame, presentation: { mount: () => () => {} } }
      })
    }
    // One injected registry: every mount builds its page from ITS factory.
    let factoryIndex = 0
    const factory: BrowserPlusPageFactory = options => factories[factoryIndex++]!(options)
    const store = createBrowserPlusStore().create('spec')
    const face: BrowserPlusTranslateFaceLike = {
      translate: async () => ({ ok: true, value: { translations: ['你好'], provider: 'google-free' } }),
    }
    const injected = createBrowserPlusControllers(store.actions, factory, () => true, {
      face: () => face,
      settings: () => ({ enabled: true, mode: 'fulltext', target: 'zh-CN', provider: 'google-free' }) as never,
    })
    for (const [index, tabId] of ['tab-a', 'tab-b'].entries()) {
      injected.mount({ tabId: tabId as TabId, signal: new AbortController().signal, viewportId: `v${String(index)}`, applicationOrigin: 'https://app.example', initial: undefined, initialUrl: undefined, openTab: () => {} })
    }
    return { injected, frames, extracts: () => [...extractCounts] }
  }
  const settleAll = async (): Promise<void> => { for (let i = 0; i < 5; i++) await Promise.resolve() }
  const state = (lab: TabLab, tab: string) => lab.injected.keyedHooks.browserState(tab as TabId)!.getSnapshot()

  it("tab A's translation leaves tab B untouched, and B's navigation never auto-translates B", async () => {
    const lab = makeTwoTabLab()
    lab.frames[0]!.observe('https://a.example/')
    lab.frames[1]!.observe('https://b.example/')
    lab.injected.toggleTranslate('tab-a' as TabId)
    await settleAll()
    expect(state(lab, 'tab-a').translation.status).toBe('done')
    expect(state(lab, 'tab-b').translation.status).toBe('off') // B never ran anything
    expect(lab.extracts()[0]).toBeGreaterThan(0)
    expect(lab.extracts()[1]).toBeUndefined()
    // B navigates: no flag of its own, no auto-translation, no cross-bleed from A
    lab.frames[1]!.beginNavigation()
    lab.frames[1]!.finishNavigation('https://b.example/next')
    await settleAll()
    expect(state(lab, 'tab-b').translation.status).toBe('off')
    expect(state(lab, 'tab-a').translation.status).toBe('done') // A's state survives B's navigation
    expect(lab.extracts()[1]).toBeUndefined()
  })

  it("stopping tab A does not stop tab B's own enabled flag from retranslating", async () => {
    const lab = makeTwoTabLab()
    lab.frames[0]!.observe('https://a.example/')
    lab.frames[1]!.observe('https://b.example/')
    lab.injected.toggleTranslate('tab-a' as TabId)
    lab.injected.toggleTranslate('tab-b' as TabId)
    await settleAll()
    expect(state(lab, 'tab-a').translation.status).toBe('done')
    expect(state(lab, 'tab-b').translation.status).toBe('done')
    // Stop A (done -> restore); B's enabled flag must survive A's stop
    lab.injected.toggleTranslate('tab-a' as TabId)
    await settleAll()
    expect(state(lab, 'tab-a').translation.status).toBe('off')
    lab.frames[1]!.beginNavigation()
    lab.frames[1]!.finishNavigation('https://b.example/next')
    await settleAll()
    expect(state(lab, 'tab-b').translation.status).toBe('done') // B retranslated on its own navigation
  })
})

describe('restore reloads the page (plan-010 T54: revert = fresh original document)', () => {
  const state = (lab: TranslateLab) => lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
  const settleAll = async (): Promise<void> => { for (let i = 0; i < 5; i++) await Promise.resolve() }

  it('done -> toggle reloads; the reload finishes into a pristine off tab with no re-translate', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://a.example/')
    lab.injected.toggleTranslate(TAB)
    await settleAll()
    expect(state(lab).translation.status).toBe('done')
    const extracts = lab.channel.calls.filter(code => code.includes('.extract(')).length
    lab.injected.toggleTranslate(TAB)
    expect(state(lab).translation.status).toBe('off')
    expect(lab.frame.calls).toContain('reload')
    lab.frame.beginNavigation()
    lab.frame.finishNavigation('https://a.example/')
    await settleAll()
    expect(state(lab).translation.status).toBe('off') // flag off: the fresh page stays original
    expect(lab.channel.calls.filter(code => code.includes('.extract(')).length).toBe(extracts)
  })

  it('a navigation already in flight IS the restore: a mid-cancel settle never reloads over it', async () => {
    const lab = makeTranslateLab({ pages: 2 })
    lab.frame.observe('https://a.example/')
    let calls = 0
    let rejectSecond!: (error: Error) => void
    lab.setFace({
      translate: () => {
        calls += 1
        if (calls === 1) return Promise.resolve({ ok: true, value: { translations: ['你好-1'], provider: 'google-free' } })
        return new Promise((_resolve, reject) => { rejectSecond = reject })
      },
    })
    lab.injected.toggleTranslate(TAB)
    await settleAll() // page 1 applied; parked on face call 2
    lab.injected.toggleTranslate(TAB) // the user stops mid-run (applied > 0)
    lab.frame.beginNavigation() // their link click arrives before the settle
    rejectSecond(new Error('aborted')) // the settle lands while loading
    await settleAll()
    expect(state(lab).translation.status).toBe('off')
    expect(lab.frame.calls).not.toContain('reload') // the pending document already IS the restore
    lab.frame.finishNavigation('https://a.example/next')
    await settleAll()
    expect(state(lab).translation.status).toBe('off') // user precedence: the stopped tab stays stopped
    expect(calls).toBe(2)
  })

  it('toggling ON while the restore reload is in flight converges the flag and starts on load completion', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://a.example/')
    lab.injected.toggleTranslate(TAB)
    await settleAll()
    lab.injected.toggleTranslate(TAB) // restore: reload issued
    lab.frame.beginNavigation() // the reload's loading window opens
    lab.injected.toggleTranslate(TAB) // immediate re-toggle (mode-switch workflow) mid-reload
    const mid = state(lab)
    expect(mid.translation.status).toBe('off') // no run against the dying document
    expect(lab.store.getSnapshot().byTab[TAB]!.translate).toEqual({ enabled: true, mode: 'fulltext' })
    lab.frame.finishNavigation('https://a.example/')
    await settleAll()
    expect(state(lab).translation.status).toBe('done') // the load edge starts the clean run
  })
})

describe('gateway-contract and edge guards (plan-010 T55 audit fixes)', () => {
  const state = (lab: TranslateLab) => lab.injected.keyedHooks.browserState(TAB)!.getSnapshot()
  const settleAll = async (): Promise<void> => { for (let i = 0; i < 5; i++) await Promise.resolve() }

  it('a cancelled OUTCOME (the real gateway abort contract, not a rejection) still reverts applied pages', async () => {
    const lab = makeTranslateLab({ pages: 2 })
    lab.frame.observe('https://a.example/')
    let calls = 0
    lab.setFace({
      // The production gateway resolves an aborted invocation as
      // {ok:false, code:'gateway/cancelled'} — never a rejection. The lab
      // default models aborts as rejections, which hid the audit's BLOCKER.
      translate: (_request, signal) => {
        calls += 1
        if (calls === 1) return Promise.resolve({ ok: true, value: { translations: ['你好-1'], provider: 'google-free' } })
        return new Promise(resolve => {
          signal?.addEventListener('abort', () => {
            resolve({ ok: false, error: { code: 'gateway/cancelled', message: 'translation cancelled' } })
          }, { once: true })
        }) as never
      },
    })
    lab.injected.toggleTranslate(TAB)
    await settleAll() // page 1 applied; parked on face call 2
    lab.injected.toggleTranslate(TAB) // user stop -> abort -> cancelled OUTCOME
    await settleAll()
    expect(lab.frame.calls).toContain('reload') // the applied page reverts via a fresh document
    expect(state(lab).translation.status).toBe('off')
    expect(lab.store.getSnapshot().byTab[TAB]!.translate).toEqual({ enabled: false, mode: 'fulltext' })
  })

  it('a hash-only in-page edge never retriggers a finished translation (no duplicate spans, no wasted cycle)', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://a.example/')
    lab.injected.toggleTranslate(TAB)
    await settleAll()
    expect(state(lab).translation.status).toBe('done')
    const extracts = lab.channel.calls.filter(code => code.includes('.extract(')).length
    lab.frame.finishNavigation('https://a.example/#h2') // same document, fragment only
    await settleAll()
    expect(state(lab).translation.status).toBe('done')
    expect(lab.channel.calls.filter(code => code.includes('.extract(')).length).toBe(extracts)
  })

  it('a failed main-frame load never auto-runs against the errored document', async () => {
    const lab = makeTranslateLab()
    lab.frame.observe('https://a.example/')
    lab.injected.toggleTranslate(TAB)
    await settleAll()
    expect(state(lab).translation.status).toBe('done')
    const extracts = lab.channel.calls.filter(code => code.includes('.extract(')).length
    lab.frame.beginNavigation()
    lab.frame.failLoad() // did-fail-load shape: loading false, error set, stale target
    await settleAll()
    expect(lab.channel.calls.filter(code => code.includes('.extract(')).length).toBe(extracts)
    lab.frame.finishNavigation('https://a.example/')
    await settleAll()
    expect(state(lab).translation.status).toBe('done') // the next successful navigation still retranslates
  })
})
