/** Settings section body (ADR-009 skeleton): About, translate toggle, reset. */
import { useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { Button, Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { BrowserPlusSettingsInjected } from '../settings.ts'
import { browserPlusClasses as css, injectBrowserPlusStyles } from './styles.ts'

/** Build-time version injected by esbuild define; '' in unbundled tests. */
declare const __BROWSER_PLUS_VERSION__: string | undefined

/** Fields the reset row clears, restoring the frozen §1 defaults. */
const RESET_FIELDS = ['translate.enabled', 'translate.autoTranslateOnLoad', 'translate.mode', 'translate.targetLanguage'] as const

/** Section props: shell owner share + locale face + served form. */
export type BrowserPlusSettingsSectionProps = PropsRuntime<'settings.section'>
  & PropsLocale<'browserPlus'>
  & InjectFace<BrowserPlusSettingsInjected>

/** Render the three skeleton rows (About / translate toggle / reset). */
export function BrowserPlusSettingsSection({ t, form }: BrowserPlusSettingsSectionProps): ReactNode {
  injectBrowserPlusStyles()
  const snapshot = useSyncExternalStore(form.subscribe, form.getSnapshot)
  const translate = snapshot.value?.translate
  const version = typeof __BROWSER_PLUS_VERSION__ === 'string' ? __BROWSER_PLUS_VERSION__ : ''
  return (<div>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.about.title')}</h3>
        <p className={css.settingDesc}>{t('settings.about.description')} {t('settings.version', { version })}</p>
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.title')}</h3>
        <p className={css.settingDesc}>{t('settings.translate.description')}</p>
      </div>
      <div className={css.settingControl}>
        <Switch
          label={t('settings.translate.title')}
          checked={translate?.enabled ?? true}
          disabled={!snapshot.writable}
          onChange={(next) => { void form.set('translate.enabled', next) }}
        />
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.reset.title')}</h3>
        <p className={css.settingDesc}>{t('settings.reset.description')}</p>
      </div>
      <div className={css.settingControl}>
        <Button variant="outline" size="sm" onClick={() => { for (const field of RESET_FIELDS) void form.unset(field) }}>
          {t('settings.reset.action')}
        </Button>
      </div>
    </section>
  </div>)
}
