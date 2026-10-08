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
