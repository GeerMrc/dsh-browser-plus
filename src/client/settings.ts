/** Settings section wiring (ADR-009): configForms-gated settings.section registration. */
import type { Context } from '@deepseek-ai/cordis'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import type { BrowserPlusHostConfig } from '../index.ts'
import type { BrowserPlusKey } from './locales.ts'
import { BrowserPlusSettingsSection } from './view/BrowserPlusSettings.tsx'

/** Settings namespace = patch row id (four-string discipline), not the section id. */
const SETTINGS_ENTRY_ID = 'dsh-browser-plus'
/** Section id inside the settings nav (falls back to the gear icon). */
const SECTION_ID = 'browser-plus'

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
}

/**
 * Register the settings section behind configForms.whileServed so it exists
 * exactly while the Host serves our namespace (official session-log paradigm);
 * the four-string discipline keeps the entry id and section id distinct.
 * Save feedback is component-local inline copy (R7, websearch paradigm) —
 * no shell overlay seat.
 * @param ctx - client context with lazily-injected configForms.
 * @param t - browserPlus translate face.
 * @param onForm - receives the namespace form and the configForms injection
 * scope at apply time (the configForms injection, before any settings page
 * opens) so callers seed live settings immediately; the subscription carries
 * the pending→ready transition. Subscription lifetimes riding `scope.effect`
 * are torn down with the scope (takeover B1b — bare subscribes leaked).
 * @param loadModels - catalog loader for the dsh-llm model row.
 */
export function registerBrowserPlusSettings(ctx: Context, t: (key: BrowserPlusKey) => string, onForm?: (form: ConfigForm<BrowserPlusHostConfig>, scope: Context) => void, loadModels: () => Promise<readonly BrowserPlusModelOption[]> = async () => []): void {
  ctx.inject(['configForms'], (scope) => {
    // plan-019 T63: seed and subscribe at plugin apply time. The section's
    // inject() used to be the only onForm trigger, so every preference riding
    // this callback (bookmark display, translate gate, translate settings,
    // viewport sizes) stayed at its DEFAULT until the user opened our
    // settings page in the current session — the bookmark bar "appeared
    // late" for exactly this reason. get() returns the cached controller and
    // kicks an idempotent mirror.ensure(); a pending form publishes its
    // ready transition to the early subscribers.
    onForm?.(scope.configForms.get<BrowserPlusHostConfig>(SETTINGS_ENTRY_ID), scope)
    scope.effect(() => scope.configForms.whileServed([SETTINGS_ENTRY_ID], () =>
      scope.slots.inject('settings.section', () => scope.slots.register({
        name: 'settings.section', id: SECTION_ID, order: 17, locale: 'browserPlus',
        label: () => t('settings.nav'),
        inject: (): BrowserPlusSettingsInjected => ({
          // The same cached controller the apply-time onForm received.
          form: scope.configForms.get<BrowserPlusHostConfig>(SETTINGS_ENTRY_ID), loadModels,
        }),
      }, BrowserPlusSettingsSection))), 'dsh-browser-plus.settings')
  })
}
