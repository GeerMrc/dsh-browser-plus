/** Shortcut registration framework (ADR-0007 + R3-F8b nav commands): per-command downgrade, narrowed catch (L-4). */
import type { Context } from '@deepseek-ai/cordis'
import type { ShortcutCatalogEntry, ShortcutCommand, ShortcutCommandId } from '@deepseek-ai/dsh-client-shortcuts/client'
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { TabId } from '@deepseek-ai/dsh-client-ui-dockkit'
import type { BrowserPlusInjected } from './browser/controller.ts'
import type { BrowserPlusKey } from './locales.ts'

/** Session-keyed controller registry lifted to plugin scope so shortcut resolves can reach live tabs (D-2). */
export type BrowserPlusNavRegistry = Map<string, BrowserPlusInjected>

/** Effective key labels for one command, as the catalog serves them. */
export interface BrowserPlusShortcutLabel {
  readonly keys: readonly string[]
  readonly aria?: string
}

/** Registration failures that mean a live conflict or an unusable default, not a bug in this plugin. */
const DOWNGRADE_MESSAGES = [
  'Conflicting shortcut defaults',
  'Reserved shortcut default',
  'Duplicate shortcut command',
  'Unsupported Web shortcut',
] as const

/** @param error - thrown by shortcuts.register. @returns true when the command should degrade instead of fail loud. */
function isDowngrade(error: unknown): boolean {
  return error instanceof Error && DOWNGRADE_MESSAGES.some((prefix) => error.message.startsWith(prefix))
}

const desktopDefaults = (code: string, modifiers: readonly ('primary' | 'alt')[]) => ({
  'desktop:macos': { code, modifiers: [...modifiers] },
  'desktop:windows': { code, modifiers: [...modifiers] },
  'desktop:linux': { code, modifiers: [...modifiers] },
})

const NAV_COMMAND_IDS = ['browserPlus.nav.back', 'browserPlus.nav.forward'] as const

interface NavTarget {
  readonly sessionId: string
  readonly tabId?: string
}

/**
 * Strict-focus resolve for the nav commands: navigation only runs when the
 * command target sits inside a sidebar-right surface and resolves to a live
 * browser tab — typing in the chat must never back-navigate an invisible
 * tab (deliberate deviation from the browserPlus.new fallback precedent;
 * selector dependency: [data-sidebar-right-session], host-internal).
 * @param deps - registry, translate face, and the command-target resolver.
 * @returns the resolve callback for a nav ShortcutCommand.
 */
export function createNavResolve(deps: {
  readonly registry: BrowserPlusNavRegistry
  readonly t: (key: BrowserPlusKey) => string
  readonly commandTarget: (element: Element | null) => NavTarget | undefined
}, command: 'goBack' | 'goForward'): (element: Element | null | undefined) => { status: 'pass' } | { status: 'blocked'; reason: string } | { status: 'handled'; run: () => void } {
  return (element) => {
    if (!(element instanceof Element) || element.closest('[data-sidebar-right-session]') === null) return { status: 'pass' }
    const target = deps.commandTarget(element)
    if (target === undefined || target.tabId === undefined) return { status: 'pass' }
    const controller = deps.registry.get(target.sessionId)
    if (controller === undefined || controller.keyedHooks.browserState(target.tabId) === undefined) return { status: 'pass' }
    const tabId = target.tabId as TabId
    return {
      status: 'handled',
      run: () => { if (command === 'goBack') controller.goBack(tabId); else controller.goForward(tabId) },
    }
  }
}

/**
 * Copy the nav commands' effective key labels from the shortcuts catalog
 * into the plugin-scope store consumed by tooltips and menu entries.
 * @param catalog - the shortcuts catalog snapshot.
 * @param store - destination snapshot store (replaced atomically).
 */
export function publishNavShortcuts(catalog: readonly ShortcutCatalogEntry[], store: SnapshotStore<Record<string, BrowserPlusShortcutLabel>>): void {
  const next: Record<string, BrowserPlusShortcutLabel> = {}
  for (const entry of catalog) {
    if (!(NAV_COMMAND_IDS as readonly string[]).includes(entry.id) || entry.keys === undefined) continue
    next[entry.id] = { keys: entry.keys, ...(entry.aria === undefined ? {} : { aria: entry.aria }) }
  }
  store.set(next)
}

/**
 * Register the ADR-0007 commands plus the nav pair. Each command downgrades
 * independently: a conflict (the official browser row re-enabled, a
 * duplicate, a reserved default) logs and skips that command only; any other
 * error rethrows (L-4). translate.toggle and viewport.mode decline to handle
 * until P3/P4 wire them (T35/T43) — their keybindings are editable and
 * persisted meanwhile. The nav pair runs live through the plugin-scope
 * registry (D-2) with strict focus semantics, and the catalog subscription
 * feeds effective key labels to tooltips and menu entries.
 * @param ctx - client context with lazily-injected shortcuts.
 * @param t - browserPlus translate face.
 * @param registry - session-keyed controller registry (shared with installFrames).
 * @param navStore - plugin-scope store for effective nav key labels.
 */
export function registerBrowserPlusShortcuts(ctx: Context, t: (key: BrowserPlusKey) => string, registry: BrowserPlusNavRegistry, navStore: SnapshotStore<Record<string, BrowserPlusShortcutLabel>>): void {
  const navResolve = (command: 'goBack' | 'goForward') =>
    ({ target: element }: { target?: Element | null }) => createNavResolve({ registry, t, commandTarget: (anchor) => ctx.sidebarRight.commandTarget(anchor) }, command)(element ?? null)
  const commands: readonly ShortcutCommand[] = [
    {
      id: 'browserPlus.new' as ShortcutCommandId,
      label: () => t('guide.title'),
      aliases: ['browser plus', 'new browser tab'],
      defaults: desktopDefaults('KeyT', ['primary']),
      regions: ['page', 'editable', 'terminal'],
      modals: [],
      resolve: ({ target: element }) => {
        const target = ctx.sidebarRight.commandTarget(element)
        if (target === undefined) return { status: 'blocked', reason: t('shortcut.noSession') }
        return { status: 'handled', run: () => { ctx.sidebarRight.openTabFromTarget('browser', target) } }
      },
    },
    {
      id: 'browserPlus.translate.toggle' as ShortcutCommandId,
      label: () => t('shortcut.translateToggle'),
      aliases: ['browser plus', 'translate'],
      defaults: desktopDefaults('KeyT', ['primary', 'alt']),
      regions: ['page', 'editable', 'terminal'],
      modals: [],
      resolve: () => ({ status: 'pass' }),
    },
    {
      id: 'browserPlus.viewport.mode' as ShortcutCommandId,
      label: () => t('shortcut.viewportMode'),
      aliases: ['browser plus', 'viewport mode'],
      defaults: desktopDefaults('KeyM', ['primary', 'alt']),
      regions: ['page', 'editable', 'terminal'],
      modals: [],
      resolve: () => ({ status: 'pass' }),
    },
    {
      id: 'browserPlus.nav.back' as ShortcutCommandId,
      label: () => t('back'),
      aliases: ['browser plus', 'back'],
      defaults: {
        'desktop:macos': { code: 'BracketLeft', modifiers: ['primary'] },
        'desktop:windows': { code: 'ArrowLeft', modifiers: ['alt'] },
        'desktop:linux': { code: 'BracketLeft', modifiers: ['primary'] },
      },
      regions: ['page', 'editable', 'terminal'],
      modals: [],
      resolve: navResolve('goBack'),
    },
    {
      id: 'browserPlus.nav.forward' as ShortcutCommandId,
      label: () => t('forward'),
      aliases: ['browser plus', 'forward'],
      defaults: {
        'desktop:macos': { code: 'BracketRight', modifiers: ['primary'] },
        'desktop:windows': { code: 'ArrowRight', modifiers: ['alt'] },
        'desktop:linux': { code: 'BracketRight', modifiers: ['primary'] },
      },
      regions: ['page', 'editable', 'terminal'],
      modals: [],
      resolve: navResolve('goForward'),
    },
  ]
  ctx.inject(['shortcuts'], (scope) => {
    for (const command of commands) {
      try {
        scope.effect(() => scope.shortcuts.register(command), `dsh-browser-plus: ${command.id}`)
      } catch (error) {
        if (!isDowngrade(error)) throw error
        // ADR-0007 fallback: when the official row is (re-)enabled its
        // browser.new owns primary+T and registration throws; degrade to
        // unregistered — Cmd+T still opens our tab via kind dispatch.
        console.warn(`dsh-browser-plus: ${command.id} not registered (${String(error)}); ${command.id === 'browserPlus.new' ? 'relying on browser.new kind dispatch' : 'binding stays editable'}`)
      }
    }
    scope.effect(() => {
      const refresh = (): void => { publishNavShortcuts(scope.shortcuts.catalog.getSnapshot(), navStore) }
      refresh()
      return scope.shortcuts.catalog.subscribe(refresh)
    }, 'dsh-browser-plus: nav shortcut labels')
  })
}
