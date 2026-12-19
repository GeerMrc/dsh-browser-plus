// Client apply assembly spec (plan R5): registration faces, bridge detection,
// keepMounted wiring, shared store identity, and the ADR-0007 shortcut fallback.
import { describe, expect, it, vi } from 'vitest'
vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  Button: (props: { children?: unknown }) => props.children,
  Tooltip: (props: { children?: unknown }) => props.children,
  IconChevronLeftOutlineRegular: () => null,
  IconChevronRightOutlineRegular: () => null,
  IconLinkOutlineRegular: () => null,
  IconRefreshOutlineRegular: () => null,
  IconRightUpOutlineRegular: () => null,
  IconGlobeOutlineRegular: () => null,
  GuideArtworkBrowser: () => null,
}))
import { apply, inject } from '../../src/client/index.ts'
import { translateEnabledStore } from '../../src/client/translate-enabled.ts'
import { bookmarkDisplayStore } from '../../src/client/bookmark-display.ts'

interface SeatCall { readonly name: string; readonly options: Record<string, unknown> }

function makeCtx(overrides: { readonly desktopBridge?: object } = {}) {
  const effects: Array<() => void> = []
  const seats: SeatCall[] = []
  const tabRegistrations: Array<Record<string, unknown>> = []
  const localeRegistrations: Array<[string, unknown]> = []
  const lazyInjections: Array<[string[], (scope: unknown) => void]> = []
  const registerShortcut = vi.fn()
  const ctx = {
    effect: vi.fn((fn: () => void) => { effects.push(fn); return () => {} }),
    inject: vi.fn((names: string[], fn: (scope: unknown) => void) => { lazyInjections.push([names, fn]) }),
    locale: {
      bind: vi.fn(() => (key: string) => key),
      register: vi.fn((ns: string, dict: unknown) => { localeRegistrations.push([ns, dict]) }),
    },
    sidebarRightTabs: { register: vi.fn((definition: Record<string, unknown>) => { tabRegistrations.push(definition) }) },
    sidebarRight: { openTabs: { getSnapshot: () => [] }, commandTarget: vi.fn(), openTabFromTarget: vi.fn() },
    slots: { inject: vi.fn(() => () => {} ) },
    shortcuts: { register: registerShortcut },
  }
  return { ctx, effects, seats, tabRegistrations, localeRegistrations, lazyInjections, registerShortcut }
}

describe('apply assembly (apply.client face)', () => {
  it('declares the four service injects', () => {
    expect(inject).toEqual(['slots', 'locale', 'sidebarRight', 'sidebarRightTabs'])
  })

  it('registers the locale dictionary and the browser tab kind', () => {
    const lab = makeCtx()
    apply(lab.ctx as never)
    lab.effects.forEach(run => run())
    expect(lab.localeRegistrations[0][0]).toBe('browserPlus')
    expect(lab.tabRegistrations[0].kind).toBe('browser')
    expect(lab.tabRegistrations[0].multiple).toBe(true)
    // no bridge injected -> keepMounted false (dual-condition detection)
    expect(lab.tabRegistrations[0].keepMounted).toBe(false)
  })

  it('seeds and tracks the translate-enabled store through the served settings form (plan-017 T59)', () => {
    // Drive the real apply()'s settings wiring: the configForms lazy
    // injection hands the form to the index.ts subscriber at apply time
    // (plan-019 T63 — no settings page needed); the store must seed from the
    // served value and follow flips.
    const listeners = new Set<() => void>()
    let served: { translate?: { enabled?: boolean } } = { translate: { enabled: false } }
    let cached = { status: 'ready' as const, value: served, base: undefined, user: undefined, revision: 1, writable: true, mode: 'host' as const }
    const form = {
      getSnapshot: () => cached,
      subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
      set: vi.fn(), unset: vi.fn(), mutate: vi.fn(async () => true),
    }
    const effects: Array<() => void> = []
    const lazyInjections: Array<[string[], (scope: unknown) => void]> = []
    const whileServed: Array<() => () => void> = []
    const slotInjects: Array<() => () => void> = []
    const slotRegistrations: Array<Record<string, unknown>> = []
    const ctx = {
      effect: vi.fn((fn: () => void) => { effects.push(fn); return () => {} }),
      inject: vi.fn((names: string[], fn: (scope: unknown) => void) => { lazyInjections.push([names, fn]) }),
      locale: { bind: vi.fn(() => (key: string) => key), register: vi.fn() },
      sidebarRightTabs: { register: vi.fn() },
      sidebarRight: { openTabs: { getSnapshot: () => [] }, commandTarget: vi.fn(), openTabFromTarget: vi.fn() },
      slots: { inject: vi.fn((_name: string, register: () => () => void) => { slotInjects.push(register); return () => {} }), register: vi.fn((options: Record<string, unknown>) => { slotRegistrations.push(options); return () => {} }) },
      shortcuts: { register: vi.fn() },
      configForms: { get: vi.fn(() => form), whileServed: vi.fn((_ns: readonly string[], register: () => () => void) => { whileServed.push(register); return () => {} }) },
    }
    try {
      apply(ctx as never)
      effects.forEach(run => run())
      lazyInjections.forEach(([names, fn]) => { if (names.includes('configForms')) fn(ctx) })
      effects.forEach(run => run())
      whileServed.forEach(register => register())
      slotInjects.forEach(register => register())
      const section = slotRegistrations.find(options => options.id === 'browser-plus')
      ;(section!.inject as () => unknown)()
      expect(translateEnabledStore.getSnapshot().enabled).toBe(false) // seeded, subscribe replays nothing
      served = { translate: { enabled: true } }
      cached = { ...cached, value: served, revision: 2 }
      listeners.forEach(listener => listener())
      expect(translateEnabledStore.getSnapshot().enabled).toBe(true) // follows the form
    } finally {
      translateEnabledStore.set({ enabled: true })
    }
  })

  it('preferences seed as soon as the configForms injection runs — no settings page opened (plan-019 T63)', () => {
    const listeners = new Set<() => void>()
    let cached = { status: 'ready' as const, value: { translate: { enabled: false }, web: { bookmarkDisplay: 'bar' } }, base: undefined, user: undefined, revision: 1, writable: true, mode: 'host' as const }
    const form = {
      getSnapshot: () => cached,
      subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
      set: vi.fn(), unset: vi.fn(), mutate: vi.fn(async () => true),
    }
    const effects: Array<() => void> = []
    const lazyInjections: Array<[string[], (scope: unknown) => void]> = []
    const ctx = {
      effect: vi.fn((fn: () => void) => { effects.push(fn); return () => {} }),
      inject: vi.fn((names: string[], fn: (scope: unknown) => void) => { lazyInjections.push([names, fn]) }),
      locale: { bind: vi.fn(() => (key: string) => key), register: vi.fn() },
      sidebarRightTabs: { register: vi.fn() },
      sidebarRight: { openTabs: { getSnapshot: () => [] }, commandTarget: vi.fn(), openTabFromTarget: vi.fn() },
      slots: { inject: vi.fn(() => () => {}), register: vi.fn() },
      shortcuts: { register: vi.fn() },
      configForms: { get: vi.fn(() => form), whileServed: vi.fn(() => () => {}) },
    }
    try {
      apply(ctx as never)
      effects.forEach(run => run())
      // ONLY the configForms lazy injection — whileServed / settings.section / panel never run.
      lazyInjections.forEach(([names, fn]) => { if (names.includes('configForms')) fn(ctx) })
      expect(bookmarkDisplayStore.getSnapshot().display).toBe('bar') // seeded at apply, not on first settings visit
      expect(translateEnabledStore.getSnapshot().enabled).toBe(false)
    } finally {
      bookmarkDisplayStore.set({ display: 'menu' })
      translateEnabledStore.set({ enabled: true })
    }
  })

  it('re-rendering the settings section inject adds no further form subscriptions (plan-019 T63; review B-3)', () => {
    const listeners = new Set<() => void>()
    let subscribeCalls = 0
    let cached = { status: 'ready' as const, value: undefined, base: undefined, user: undefined, revision: 1, writable: true, mode: 'host' as const }
    const form = {
      getSnapshot: () => cached,
      subscribe: (listener: () => void) => { subscribeCalls += 1; listeners.add(listener); return () => { listeners.delete(listener) } },
      set: vi.fn(), unset: vi.fn(), mutate: vi.fn(async () => true),
    }
    const effects: Array<() => void> = []
    const lazyInjections: Array<[string[], (scope: unknown) => void]> = []
    const whileServed: Array<() => () => void> = []
    const slotInjects: Array<() => () => void> = []
    const slotRegistrations: Array<Record<string, unknown>> = []
    const ctx = {
      effect: vi.fn((fn: () => void) => { effects.push(fn); return () => {} }),
      inject: vi.fn((names: string[], fn: (scope: unknown) => void) => { lazyInjections.push([names, fn]) }),
      locale: { bind: vi.fn(() => (key: string) => key), register: vi.fn() },
      sidebarRightTabs: { register: vi.fn() },
      sidebarRight: { openTabs: { getSnapshot: () => [] }, commandTarget: vi.fn(), openTabFromTarget: vi.fn() },
      slots: { inject: vi.fn((_n: string, register: () => () => void) => { slotInjects.push(register); return () => {} }), register: vi.fn((options: Record<string, unknown>) => { slotRegistrations.push(options); return () => {} }) },
      shortcuts: { register: vi.fn() },
      configForms: { get: vi.fn(() => form), whileServed: vi.fn((_ns: readonly string[], register: () => () => void) => { whileServed.push(register); return () => {} }) },
    }
    try {
      apply(ctx as never)
      effects.forEach(run => run())
      const rootEffects = effects.length
      lazyInjections.forEach(([names, fn]) => { if (names.includes('configForms')) fn(ctx) })
      // B1b moved the three form subscriptions onto the injection-scope
      // effect — run exactly the effects registered during the injection
      // (real cordis runs them immediately; the fake parks them).
      effects.slice(rootEffects).forEach(run => run())
      expect(subscribeCalls).toBe(3) // syncDisplay + translateEnabled + the viewport watcher — exactly one onForm
      whileServed.forEach(register => register())
      slotInjects.forEach(register => register())
      const section = slotRegistrations.find(options => options.id === 'browser-plus')
      ;(section!.inject as () => unknown)()
      ;(section!.inject as () => unknown)() // re-render: the cached inject result adds no subscription
      expect(subscribeCalls).toBe(3)
    } finally {
      bookmarkDisplayStore.set({ display: 'menu' })
      translateEnabledStore.set({ enabled: true })
    }
  })

  it('disposing the configForms injection scope tears down all three form subscriptions (takeover 2026-12-20 B1b)', () => {
    // The sync block (bookmark display, translate gate, viewport watcher) used
    // to subscribe the form bare, dropping every unsubscribe handle — plugin
    // teardown or a configForms re-injection leaked all three listeners. The
    // subscriptions must ride an effect on the injection scope so its disposer
    // removes them.
    const listeners = new Set<() => void>()
    let cached = { status: 'ready' as const, value: undefined, base: undefined, user: undefined, revision: 1, writable: true, mode: 'host' as const }
    const form = {
      getSnapshot: () => cached,
      subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
      set: vi.fn(), unset: vi.fn(), mutate: vi.fn(async () => true),
    }
    const effects: Array<() => void> = []
    const lazyInjections: Array<[string[], (scope: unknown) => void]> = []
    const ctx = {
      effect: vi.fn((fn: () => void) => { effects.push(fn); return () => {} }),
      inject: vi.fn((names: string[], fn: (scope: unknown) => void) => { lazyInjections.push([names, fn]) }),
      locale: { bind: vi.fn(() => (key: string) => key), register: vi.fn() },
      sidebarRightTabs: { register: vi.fn() },
      sidebarRight: { openTabs: { getSnapshot: () => [] }, commandTarget: vi.fn(), openTabFromTarget: vi.fn() },
      slots: { inject: vi.fn(() => () => {}), register: vi.fn() },
      shortcuts: { register: vi.fn() },
      configForms: { get: vi.fn(() => form), whileServed: vi.fn(() => () => {}) },
    }
    apply(ctx as never)
    effects.forEach(run => run())
    const before = effects.length
    lazyInjections.forEach(([names, fn]) => { if (names.includes('configForms')) fn(ctx) })
    // Effects registered during the injection carry the teardown handles.
    const disposers = effects.slice(before).map(run => (run as unknown as () => () => void)())
    expect(listeners.size).toBe(3)
    disposers.forEach(dispose => dispose())
    expect(listeners.size).toBe(0)
  })

  it('keepMounted becomes true only with a protocol-1 bridge', () => {
    const globalWithBridge = globalThis as typeof globalThis & { dshDesktop?: { protocolVersion: number; browser?: object } }
    const original = globalWithBridge.dshDesktop
    globalWithBridge.dshDesktop = { protocolVersion: 1, browser: { acquire: vi.fn(), release: vi.fn(), onOpenRequested: vi.fn() } }
    try {
      const lab = makeCtx()
      apply(lab.ctx as never)
      lab.effects.forEach(run => run())
      expect(lab.tabRegistrations[0].keepMounted).toBe(true)
    } finally {
      globalWithBridge.dshDesktop = original
    }
  })

  it('shortcut conflict degrades to unregistered without throwing (ADR-0007)', () => {
    const lab = makeCtx()
    lab.registerShortcut.mockImplementation(() => { throw new Error('Conflicting shortcut defaults') })
    apply(lab.ctx as never)
    expect(() => { lab.lazyInjections.forEach(([names, fn]) => { if (names.includes('shortcuts')) fn({ effect: (g: () => void) => g(), shortcuts: { register: lab.registerShortcut, catalog: { getSnapshot: () => [], subscribe: () => () => {} } } }) }) }).not.toThrow()
    expect(lab.registerShortcut).toHaveBeenCalled()
  })

  it('injects remote.models for the dsh-llm model catalog (T41; R25 models-remote migration)', () => {
    const lab = makeCtx()
    apply(lab.ctx as never)
    // 0.2.3-alpha.3 renamed the catalog to remote.models.catalog(); the old
    // remote.session key no longer carries modelCatalog on the 0.3.0 line.
    const modelsInjection = lab.lazyInjections.find(([names]) => names.includes('remote.models'))
    expect(modelsInjection).toBeDefined()
    expect(modelsInjection![0]).toEqual(['remote', 'remote.models'])
    expect(lab.lazyInjections.find(([names]) => names.includes('remote.session'))).toBeUndefined()
  })

  it('registers body and title seats through slots.inject', () => {
    const lab = makeCtx()
    apply(lab.ctx as never)
    lab.effects.forEach(run => run())
    const seatNames = lab.ctx.slots.inject.mock.calls.map((call: unknown[]) => call[0] as string)
    expect(seatNames).toContain('sidebar.right.pane.tab')
    expect(seatNames).toContain('sidebar.right.pane.tab.title')
  })
})

describe('shortcut framework (T22: three commands, per-command downgrade, narrowed catch)', () => {
  const runShortcuts = (lab: ReturnType<typeof makeCtx>): void => {
    lab.lazyInjections.forEach(([names, fn]) => {
      if (names.includes('shortcuts')) fn({ effect: (g: () => void) => g(), shortcuts: { register: lab.registerShortcut, catalog: { getSnapshot: () => [], subscribe: () => () => {} } } })
    })
  }
  const registeredIds = (lab: ReturnType<typeof makeCtx>): string[] =>
    lab.registerShortcut.mock.calls.map((call: unknown[]) => (call[0] as { id: string }).id)

  it('registers all ADR-0007 commands with platform-declared defaults (zero throws)', () => {
    const lab = makeCtx()
    apply(lab.ctx as never)
    expect(() => runShortcuts(lab)).not.toThrow()
    expect(registeredIds(lab)).toEqual(['browserPlus.new', 'browserPlus.translate.toggle', 'browserPlus.viewport.mode', 'browserPlus.nav.back', 'browserPlus.nav.forward'])
    const commands = lab.registerShortcut.mock.calls.map((call: unknown[]) => call[0] as Record<string, unknown>)
    const [newCommand, translateCommand, modeCommand] = commands
    expect(newCommand.defaults).toEqual({
      'desktop:macos': { code: 'KeyT', modifiers: ['primary'] },
      'desktop:windows': { code: 'KeyT', modifiers: ['primary'] },
      'desktop:linux': { code: 'KeyT', modifiers: ['primary'] },
    })
    expect(translateCommand.defaults).toEqual({
      'desktop:macos': { code: 'KeyT', modifiers: ['primary', 'alt'] },
      'desktop:windows': { code: 'KeyT', modifiers: ['primary', 'alt'] },
      'desktop:linux': { code: 'KeyT', modifiers: ['primary', 'alt'] },
    })
    expect(modeCommand.defaults).toEqual({
      'desktop:macos': { code: 'KeyM', modifiers: ['primary', 'alt'] },
      'desktop:windows': { code: 'KeyM', modifiers: ['primary', 'alt'] },
      'desktop:linux': { code: 'KeyM', modifiers: ['primary', 'alt'] },
    })
    expect(newCommand.regions).toEqual(['page', 'editable', 'terminal'])
    expect(translateCommand.regions).toEqual(['page', 'editable', 'terminal'])
    // translate.toggle runs the T33 trigger (T35); viewport.mode declines until T43
    expect((translateCommand.resolve as (context: unknown) => unknown)({})).toEqual({ status: 'pass' })
    expect((modeCommand.resolve as (context: unknown) => unknown)({})).toEqual({ status: 'pass' })
    for (const command of commands) expect(typeof (command.label as () => string)()).toBe('string')
  })

  it('a conflict on one command downgrades only that command', () => {
    const lab = makeCtx()
    const succeeded: string[] = []
    lab.registerShortcut.mockImplementation((command: { id: string }) => {
      if (command.id === 'browserPlus.translate.toggle') {
        throw new Error('Conflicting shortcut defaults: browserPlus.translate.toggle and browser.new (desktop:macos)')
      }
      succeeded.push(command.id)
    })
    apply(lab.ctx as never)
    expect(() => runShortcuts(lab)).not.toThrow()
    expect(lab.registerShortcut.mock.calls).toHaveLength(5) // every command attempted
    expect(succeeded).toEqual(['browserPlus.new', 'browserPlus.viewport.mode', 'browserPlus.nav.back', 'browserPlus.nav.forward'])
  })

  it('all four known registration-conflict prefixes degrade without throwing', () => {
    for (const message of ['Conflicting shortcut defaults: x and y (desktop:macos)', 'Reserved shortcut default: browserPlus.new', 'Duplicate shortcut command: browserPlus.new', 'Unsupported Web shortcut: primary+alt+KeyT']) {
      const lab = makeCtx()
      lab.registerShortcut.mockImplementation(() => { throw new Error(message) })
      apply(lab.ctx as never)
      expect(() => runShortcuts(lab), message).not.toThrow()
    }
  })

  it('unknown registration errors rethrow (L-4 cleared: the catch no longer swallows bugs)', () => {
    const lab = makeCtx()
    lab.registerShortcut.mockImplementation(() => { throw new Error('boom: registry closed') })
    apply(lab.ctx as never)
    expect(() => runShortcuts(lab)).toThrow('boom: registry closed')
  })
})

describe('nav shortcut commands (R3-F8b: back/forward, strict focus semantics)', () => {
  const runShortcuts = (lab: ReturnType<typeof makeCtx>): void => {
    lab.lazyInjections.forEach(([names, fn]) => {
      if (names.includes('shortcuts')) fn({ effect: (g: () => void) => g(), shortcuts: { register: lab.registerShortcut, catalog: { getSnapshot: () => [], subscribe: () => () => {} } } })
    })
  }

  it('registers five commands; nav defaults are platform-conventional and linux-safe', () => {
    const lab = makeCtx()
    apply(lab.ctx as never)
    expect(() => runShortcuts(lab)).not.toThrow()
    const commands = lab.registerShortcut.mock.calls.map((call: unknown[]) => call[0] as Record<string, unknown>)
    expect(commands.map((command) => command.id)).toEqual([
      'browserPlus.new', 'browserPlus.translate.toggle', 'browserPlus.viewport.mode', 'browserPlus.nav.back', 'browserPlus.nav.forward',
    ])
    const back = commands[3]
    const forward = commands[4]
    expect(back.defaults).toEqual({
      'desktop:macos': { code: 'BracketLeft', modifiers: ['primary'] },
      'desktop:windows': { code: 'ArrowLeft', modifiers: ['alt'] },
      'desktop:linux': { code: 'BracketLeft', modifiers: ['primary'] },
    })
    expect(forward.defaults).toEqual({
      'desktop:macos': { code: 'BracketRight', modifiers: ['primary'] },
      'desktop:windows': { code: 'ArrowRight', modifiers: ['alt'] },
      'desktop:linux': { code: 'BracketRight', modifiers: ['primary'] },
    })
    for (const command of [back, forward]) {
      expect(command.regions).toEqual(['page', 'editable', 'terminal'])
      expect(command.modals).toEqual([])
    }
  })
})

describe('translate remote mount (T30: lazy remote injection mounts the contribution)', () => {
  it('injects remote lazily and mounts the handwritten contribution once', async () => {
    const lab = makeCtx()
    apply(lab.ctx as never)
    const remoteInjection = lab.lazyInjections.find(([names]) => names.includes('remote'))
    expect(remoteInjection).toBeDefined()
    const disposer = vi.fn(async () => {})
    const namespace = { translate: vi.fn(async () => ({ ok: true, value: { translations: [], provider: 'google-free' } })) }
    const effects: Array<() => void> = []
    const scope = {
      effect: (fn: () => unknown) => { effects.push(fn as () => void); return () => {} },
      inject: vi.fn((names: string[], fn: (inner: unknown) => void) => {
        fn(scope)
        return Promise.resolve()
      }),
      remote: {
        $mount: vi.fn(async (contribution: { package: string; descriptors: readonly { method: string }[] }) => {
          void contribution
          return disposer
        }),
        browserPlusTranslate: namespace,
      },
    }
    expect(() => remoteInjection![1](scope)).not.toThrow()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(scope.remote.$mount).toHaveBeenCalledTimes(1)
    expect(scope.remote.$mount.mock.calls[0]![0].package).toBe('dsh-browser-plus')
    expect(scope.remote.$mount.mock.calls[0]![0].descriptors[0]!.method).toBe('translate')
    // the namespace face injection happened and registered a face effect
    expect(scope.inject).toHaveBeenCalledWith(['remote.browserPlusTranslate'], expect.any(Function))
    expect(effects.length).toBeGreaterThanOrEqual(2)
  })

  it('a scope torn down during the $mount await disposes immediately and registers nothing further (takeover 2026-12-20 B1c)', async () => {
    const lab = makeCtx()
    apply(lab.ctx as never)
    const remoteInjection = lab.lazyInjections.find(([names]) => names.includes('remote'))
    const mountDisposer = vi.fn(async () => {})
    const effects: Array<() => () => void> = []
    let resolveMount: ((disposer: () => Promise<void>) => void) | undefined
    const scope = {
      effect: (fn: () => (() => void)) => { effects.push(fn); return () => {} },
      inject: vi.fn(() => Promise.resolve()),
      remote: {
        $mount: vi.fn(() => new Promise<() => Promise<void>>(resolve => { resolveMount = resolve })),
      },
    }
    remoteInjection![1](scope as never)
    // The scope dies while $mount is still pending: run the registered
    // effects' disposers (the aliveness guard flips first).
    const disposers = effects.splice(0).map(run => run())
    disposers.forEach(dispose => dispose())
    resolveMount!(mountDisposer)
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(mountDisposer).toHaveBeenCalledTimes(1) // mounted resource released, not leaked onto a dead scope
    expect(scope.inject).not.toHaveBeenCalled() // no post-death namespace wiring
    expect(effects).toHaveLength(0) // nothing registered after the await
  })

  it('a namespace-injection rejection warns and disposes the mounted contribution (takeover 2026-12-20 B1c)', async () => {
    const lab = makeCtx()
    apply(lab.ctx as never)
    const remoteInjection = lab.lazyInjections.find(([names]) => names.includes('remote'))
    const mountDisposer = vi.fn(async () => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const effects: Array<() => void> = []
      const scope = {
        effect: (fn: () => unknown) => { effects.push(fn as () => void); return () => {} },
        inject: vi.fn(() => Promise.reject(new Error('namespace refused'))),
        remote: { $mount: vi.fn(async () => mountDisposer) },
      }
      remoteInjection![1](scope as never)
      await new Promise(resolve => setTimeout(resolve, 0))
      await new Promise(resolve => setTimeout(resolve, 0))
      expect(warn).toHaveBeenCalledWith('browser-plus: translate namespace unavailable', expect.any(Error))
      expect(mountDisposer).toHaveBeenCalledTimes(1)
    } finally {
      warn.mockRestore()
    }
  })
})

describe('model catalog delegation (T41 hotfix: late injection must reach the settings row)', () => {
  it('the section loadModels delegates to remote.models.catalog even though the injection parks after apply', async () => {
    const lab = makeCtx()
    apply(lab.ctx as never)
    lab.effects.forEach(run => run())
    // The catalog namespace parks AFTER apply — this is the production order.
    const modelsInjection = lab.lazyInjections.find(([names]) => names.includes('remote.models'))
    expect(modelsInjection).toBeDefined()
    modelsInjection![1]({
      effect: (fn: () => unknown) => { void fn(); return () => {} },
      remote: { models: { catalog: async () => ({ ok: true, value: { groups: [
        { id: 'deepseek-official', name: 'DeepSeek', models: [{ id: 'deepseek-chat', name: 'deepseek-chat' }] },
      ] } }) } },
    })
    // Drive the settings registration and call the injected loadModels.
    const configForms = lab.lazyInjections.find(([names]) => names.includes('configForms'))!
    const whileServed: Array<{ namespaces: readonly string[]; register: () => () => void }> = []
    const slotRegistrations: Array<Record<string, unknown>> = []
    const sectionScope = {
      effect: (fn: () => unknown) => { void fn(); return () => {} },
      configForms: {
        get: () => ({ getSnapshot: () => ({}), subscribe: () => () => {}, set: () => {}, unset: () => {}, mutate: () => {} }),
        whileServed: (namespaces: readonly string[], register: () => () => void) => { whileServed.push({ namespaces, register }); return () => {} },
      },
      slots: {
        inject: (name: string, register: () => () => void) => { void name; void register(); return () => {} },
        register: (options: Record<string, unknown>) => { slotRegistrations.push(options); return () => {} },
      },
    }
    ;(lab.ctx.slots as { register?: unknown }).register = sectionScope.slots.register
    configForms[1](sectionScope)
    whileServed[0]!.register()
    const section = slotRegistrations.at(-1) as unknown as { inject: () => { loadModels: () => Promise<readonly { value: string; label: string }[]> } }
    const injected = section.inject()
    const options = await injected.loadModels()
    expect(options).toEqual([{ value: 'deepseek-official/deepseek-chat', label: 'DeepSeek · deepseek-chat' }])
  })
})
