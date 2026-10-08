/** Shortcut registration framework (ADR-0007): three commands, per-command downgrade, narrowed catch (L-4). */
import type { Context } from '@deepseek-ai/cordis'
import type { ShortcutCommand, ShortcutCommandId } from '@deepseek-ai/dsh-client-shortcuts/client'
import type { BrowserPlusKey } from './locales.ts'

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

/**
 * Register the three ADR-0007 commands. Each command downgrades independently:
 * a conflict (the official browser row re-enabled, a duplicate, a reserved
 * default) logs and skips that command only; any other error rethrows (L-4).
 * translate.toggle and viewport.mode decline to handle until P3/P4 wire them
 * (T35/T43) — their keybindings are editable and persisted meanwhile.
 * @param ctx - client context with lazily-injected shortcuts.
 * @param t - browserPlus translate face.
 */
export function registerBrowserPlusShortcuts(ctx: Context, t: (key: BrowserPlusKey) => string): void {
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
        console.warn(`dsh-browser-plus: ${command.id} not registered (${String(error)}); ${command.id === 'browserPlus.new' ? 'relying on browser.new kind dispatch' : 'binding stays editable, wiring lands with T35/T43'}`)
      }
    }
  })
}
