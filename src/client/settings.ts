/** Settings section wiring (ADR-009): configForms-gated settings.section registration. */
import type { Context } from '@deepseek-ai/cordis'
import type { ObservableSnapshot } from '@deepseek-ai/dsh-client-store'
import type { SettingsPathOpView } from '@deepseek-ai/dsh-api-remotes/client'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
// Type-only: registers the shell.overlay slot declaration (ui-layout owns it).
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type { BrowserPlusHostConfig } from '../index.ts'
import type { BrowserPlusKey } from './locales.ts'
import { TranslateSaveNotice, type SaveMutation } from './save-notice.ts'
import { BrowserPlusSaveToast, BrowserPlusSettingsSection } from './view/BrowserPlusSettings.tsx'

/** Settings namespace = patch row id (four-string discipline), not the section id. */
const SETTINGS_ENTRY_ID = 'dsh-browser-plus'
/** Section id inside the settings nav (falls back to the gear icon). */
const SECTION_ID = 'browser-plus'
/** Toast entry id inside the shell overlay (four-string discipline). */
const TOAST_ENTRY_ID = 'dsh-browser-plus-save-toast'

/** One selectable model row (flattened from the session model catalog). */
export interface BrowserPlusModelOption {
  readonly value: string
  readonly label: string
}

/** Props the section component needs beyond runtime/locale faces. */
export type BrowserPlusSettingsInjected = {
  /** Host settings form for the dsh-browser-plus namespace. */
  readonly form: ConfigForm<BrowserPlusHostConfig>
  /** Catalog loader for the dsh-llm model row; resolves to [] when unavailable. */
  readonly loadModels: () => Promise<readonly BrowserPlusModelOption[]>
  /** Save-outcome store; the renderer binds it into the useMutation prop (T48). */
  readonly hooks: { readonly mutation: ObservableSnapshot<SaveMutation> }
  /** Commit one atomic mutation through the shared save notice. */
  readonly commit: (ops: readonly SettingsPathOpView[]) => Promise<void>
  /** Clear the displayed save notice. */
  readonly dismiss: () => void
}

/** Props the save toast needs beyond runtime/locale faces (shares the section's store). */
export type BrowserPlusSaveToastInjected = {
  /** Save-outcome store shared with the settings section (T48). */
  readonly hooks: { readonly mutation: ObservableSnapshot<SaveMutation> }
  /** Clear the displayed save notice. */
  readonly dismiss: () => void
}

/**
 * Register the settings section behind configForms.whileServed so it exists
 * exactly while the Host serves our namespace (official session-log paradigm);
 * the four-string discipline keeps the entry id and section id distinct. The
 * save toast rides shell.overlay at this same scope, never inside
 * whileServed, so its notice stays visible after the settings panel closes.
 * @param ctx - client context with lazily-injected configForms.
 * @param t - browserPlus translate face.
 * @param onForm - receives the served form so callers can read live settings.
 * @param loadModels - catalog loader for the dsh-llm model row.
 */
export function registerBrowserPlusSettings(ctx: Context, t: (key: BrowserPlusKey) => string, onForm?: (form: ConfigForm<BrowserPlusHostConfig>) => void, loadModels: () => Promise<readonly BrowserPlusModelOption[]> = async () => []): void {
  ctx.inject(['configForms'], (scope) => {
    const form = scope.configForms.get<BrowserPlusHostConfig>(SETTINGS_ENTRY_ID)
    const save = new TranslateSaveNotice(form)
    scope.slots.inject('shell.overlay', () => scope.slots.register({
      name: 'shell.overlay', id: TOAST_ENTRY_ID, locale: 'browserPlus',
      inject: (): BrowserPlusSaveToastInjected => ({
        hooks: { mutation: save.state },
        dismiss: () => { save.dismiss() },
      }),
    }, BrowserPlusSaveToast))
    scope.effect(() => scope.configForms.whileServed([SETTINGS_ENTRY_ID], () =>
      scope.slots.inject('settings.section', () => scope.slots.register({
        name: 'settings.section', id: SECTION_ID, order: 17, locale: 'browserPlus',
        label: () => t('settings.nav'),
        inject: (): BrowserPlusSettingsInjected => {
          onForm?.(form)
          return {
            form,
            loadModels,
            hooks: { mutation: save.state },
            commit: ops => save.commit(ops),
            dismiss: () => { save.dismiss() },
          }
        },
      }, BrowserPlusSettingsSection))), 'dsh-browser-plus.settings')
  })
}
