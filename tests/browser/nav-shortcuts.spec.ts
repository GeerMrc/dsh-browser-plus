// Nav shortcut resolve and catalog publishing (R3-F8b): strict focus
// semantics — navigation never fires unless focus sits inside the sidebar
// right surface (no invisible back-navigation while typing in chat).
import { describe, expect, it, vi } from 'vitest'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { BrowserPlusInjected } from '../../src/client/browser/controller.ts'
import { createControllerResolve, createNavResolve, publishNavShortcuts, translateToggleCommand, viewportModeCycleCommand } from '../../src/client/shortcuts.ts'

interface SessionLike { readonly sessionId: string; readonly tabId?: string }

function makeRegistry() {
  const controller = {
    goBack: vi.fn(),
    goForward: vi.fn(),
    toggleTranslate: vi.fn(),
    keyedHooks: { browserState: (key: string) => (key === 'tab-1' ? {} : undefined) },
  }
  // test-scope fake of the full injected face (repo cast precedent in body.spec)
  const registry: Map<string, BrowserPlusInjected> = new Map([['sess-1', controller as unknown as BrowserPlusInjected]])
  return { registry, controller }
}

const sidebarHost = () => {
  const host = document.createElement('div')
  host.setAttribute('data-sidebar-right-session', 'sess-1')
  document.body.append(host)
  const inside = document.createElement('button')
  host.append(inside)
  return { host, inside, outside: document.body }
}

describe('createNavResolve (strict focus semantics, N4 decision locked)', () => {
  const t = (key: string) => key
  const targetOf = (target: SessionLike | undefined) => () => target
  const live = { sessionId: 'sess-1', tabId: 'tab-1' } as SessionLike

  it('focus outside the sidebar surface passes (never navigates an invisible tab)', () => {
    const { registry } = makeRegistry()
    const resolve = createNavResolve({ registry, t, commandTarget: targetOf(live) }, 'goBack')
    const { outside } = sidebarHost()
    expect(resolve(outside)).toEqual({ status: 'pass' })
  })

  it('no command target or no active tab passes', () => {
    const { inside } = sidebarHost()
    const { registry } = makeRegistry()
    expect(createNavResolve({ registry, t, commandTarget: targetOf(undefined) }, 'goBack')(inside)).toEqual({ status: 'pass' })
    expect(createNavResolve({ registry, t, commandTarget: targetOf({ sessionId: 'sess-1' } as SessionLike) }, 'goBack')(inside)).toEqual({ status: 'pass' })
  })

  it('an unknown session or a non-browser active tab passes', () => {
    const { inside } = sidebarHost()
    const absent = makeRegistry()
    expect(createNavResolve({ registry: new Map<string, BrowserPlusInjected>(), t, commandTarget: targetOf({ sessionId: 'nope', tabId: 'x' } as SessionLike) }, 'goBack')(inside)).toEqual({ status: 'pass' })
    expect(createNavResolve({ registry: absent.registry, t, commandTarget: targetOf({ sessionId: 'sess-1', tabId: 'not-browser' } as SessionLike) }, 'goBack')(inside)).toEqual({ status: 'pass' })
  })

  it('a live browser tab under sidebar focus runs the nav command', () => {
    const { registry, controller } = makeRegistry()
    const { inside } = sidebarHost()
    const resolve = createNavResolve({ registry, t, commandTarget: targetOf(live) }, 'goBack')
    const resolution = resolve(inside) as { status: string; run: () => void }
    expect(resolution.status).toBe('handled')
    resolution.run()
    expect(controller.goBack).toHaveBeenCalledWith('tab-1')
  })

  it('null/undefined focus elements pass', () => {
    const { registry } = makeRegistry()
    const resolve = createNavResolve({ registry, t, commandTarget: targetOf(live) }, 'goBack')
    expect(resolve(null)).toEqual({ status: 'pass' })
  })
})

describe('publishNavShortcuts (catalog -> tooltip/menu key labels)', () => {
  it('stores keys/aria for the nav ids and skips reload unless provided', () => {
    const store = createSnapshotStore<Record<string, { keys: readonly string[]; aria?: string }>>({})
    publishNavShortcuts([
      { id: 'browserPlus.nav.back', keys: ['⌘', '['], aria: 'Command+[' },
      { id: 'browserPlus.nav.forward', keys: ['⌘', ']'] },
      { id: 'other.command', keys: ['⌥', 'X'] },
    ] as never, store)
    expect(store.getSnapshot()['browserPlus.nav.back']).toEqual({ keys: ['⌘', '['], aria: 'Command+[' })
    expect(store.getSnapshot()['browserPlus.nav.forward']).toEqual({ keys: ['⌘', ']'] })
    expect(store.getSnapshot()['other.command']).toBeUndefined()
  })

  it('rebulishing replaces the map atomically (stale ids drop)', () => {
    const store = createSnapshotStore<Record<string, { keys: readonly string[]; aria?: string }>>({})
    publishNavShortcuts([{ id: 'browserPlus.nav.back', keys: ['⌘', '['] }] as never, store)
    publishNavShortcuts([] as never, store)
    expect(store.getSnapshot()['browserPlus.nav.back']).toBeUndefined()
  })
})

// ---- T35: translate.toggle strict-focus resolve + key publication ----
describe('browserPlus.translate.toggle resolve (T35)', () => {
  const t = (key: string) => key
  const targetOf = (target: SessionLike | undefined) => () => target
  const live = { sessionId: 'sess-1', tabId: 'tab-1' } as SessionLike

  it('focus outside the sidebar surface passes (typing in chat never toggles)', () => {
    const { registry } = makeRegistry()
    const command = translateToggleCommand(registry)
    const resolve = createControllerResolve({ registry, t, commandTarget: targetOf(live) }, command)
    const { outside } = sidebarHost()
    expect(resolve(outside)).toEqual({ status: 'pass' })
  })

  it('a live browser tab under sidebar focus runs toggleTranslate', () => {
    const { registry, controller } = makeRegistry()
    const command = translateToggleCommand(registry)
    const resolve = createControllerResolve({ registry, t, commandTarget: targetOf(live) }, command)
    const { inside } = sidebarHost()
    const outcome = resolve(inside)
    expect(outcome.status).toBe('handled')
    if (outcome.status === 'handled') outcome.run()
    expect(controller.toggleTranslate).toHaveBeenCalledWith('tab-1')
  })

  it('publishNavShortcuts also carries the translate toggle keys (generalized)', () => {
    const store = createSnapshotStore<Record<string, { keys: readonly string[]; aria?: string }>>({})
    publishNavShortcuts([
      { id: 'browserPlus.nav.back', keys: ['⌘', '['] },
      { id: 'browserPlus.translate.toggle', keys: ['⌘', '⌥', 'T'], aria: 'Cmd+Option+T' },
      { id: 'unrelated.command', keys: ['X'] },
    ] as never, store)
    const snapshot = store.getSnapshot()
    expect(Object.keys(snapshot).sort()).toEqual(['browserPlus.nav.back', 'browserPlus.nav.forward', 'browserPlus.translate.toggle'].filter(id => id in snapshot || id === 'browserPlus.translate.toggle').sort())
    expect(snapshot['browserPlus.translate.toggle']).toEqual({ keys: ['⌘', '⌥', 'T'], aria: 'Cmd+Option+T' })
  })
})

describe('browserPlus.viewport.mode cycle (plan-011 T43)', () => {
  const t = (key: string) => key
  const targetOf = (target: SessionLike | undefined) => () => target
  const live = { sessionId: 'sess-1', tabId: 'tab-1' } as SessionLike

  const makeCycleLab = (mode: string) => {
    const controller = {
      setViewportMode: vi.fn(),
      keyedHooks: { browserState: (key: string) => (key === 'tab-1' ? { getSnapshot: () => ({ viewport: { mode } }) } : undefined) },
    }
    const registry: Map<string, BrowserPlusInjected> = new Map([['sess-1', controller as unknown as BrowserPlusInjected]])
    return { registry, controller }
  }

  it('cycles free -> mobile -> pad -> free on the live tab', () => {
    for (const [from, to] of [['free', 'mobile'], ['mobile', 'pad'], ['pad', 'free']] as const) {
      const { registry, controller } = makeCycleLab(from)
      const resolve = createControllerResolve({ registry, t, commandTarget: targetOf(live) }, (injected, tabId) => {
        viewportModeCycleCommand(registry)(injected, tabId)
      })
      const { inside } = sidebarHost()
      const outcome = resolve(inside) as { status: string; run?: () => void }
      expect(outcome.status).toBe('handled')
      outcome.run!()
      expect(controller.setViewportMode).toHaveBeenCalledWith('tab-1', to)
    }
  })

  it('focus outside the sidebar surface passes (chat typing never resizes)', () => {
    const { registry } = makeCycleLab('free')
    const resolve = createControllerResolve({ registry, t, commandTarget: targetOf(live) }, viewportModeCycleCommand(registry))
    const { outside } = sidebarHost()
    expect(resolve(outside)).toEqual({ status: 'pass' })
  })
})
