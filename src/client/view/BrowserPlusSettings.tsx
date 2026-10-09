/** Settings section body: About, translate group (enabled/mode/target/provider/key), reset. */
import { useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { Button, Input, Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { BrowserPlusSettingsInjected } from '../settings.ts'
import type { BrowserPlusKey } from '../locales.ts'
import { browserPlusClasses as css, injectBrowserPlusStyles } from './styles.ts'

/** Build-time version injected by esbuild define; '' in unbundled tests. */
declare const __BROWSER_PLUS_VERSION__: string | undefined

/** Fields the reset row clears, restoring the frozen §1 defaults plus T34 additions. */
const RESET_FIELDS = ['translate.enabled', 'translate.autoTranslateOnLoad', 'translate.mode', 'translate.targetLanguage', 'translate.provider', 'translate.deeplKey'] as const

/** Explicit target languages offered beyond 'auto' (labels are locale-owned). */
const TARGET_LANGUAGES = ['zh-CN', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'ru', 'pt', 'it'] as const

/** Section props: shell owner share + locale face + served form. */
export type BrowserPlusSettingsSectionProps = PropsRuntime<'settings.section'>
  & PropsLocale<'browserPlus'>
  & InjectFace<BrowserPlusSettingsInjected>

/** Render the settings rows (About / translate group / reset). */
export function BrowserPlusSettingsSection({ t, form }: BrowserPlusSettingsSectionProps): ReactNode {
  injectBrowserPlusStyles()
  // Arrow wrappers, never bare method references: the real ConfigForm's
  // getSnapshot/subscribe are prototype methods reading `this` (E-8 — a bare
  // form.getSnapshot crashed the section against the live controller).
  const snapshot = useSyncExternalStore(
    (onStoreChange) => form.subscribe(onStoreChange),
    () => form.getSnapshot(),
  )
  const translate = snapshot.value?.translate
  const version = typeof __BROWSER_PLUS_VERSION__ === 'string' ? __BROWSER_PLUS_VERSION__ : ''
  const language = (id: string): string => t(`language.${id}` as BrowserPlusKey)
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
        <h3 className={css.settingTitle}>{t('settings.translate.mode.title')}</h3>
      </div>
      <div className={css.settingControl}>
        <Button variant={translate?.mode === 'bilingual' ? 'primary' : 'outline'} size="sm"
          onClick={() => { void form.set('translate.mode', 'bilingual') }}>{t('settings.translate.mode.bilingual')}</Button>
        {' '}
        <Button variant={translate?.mode === 'bilingual' ? 'outline' : 'primary'} size="sm"
          onClick={() => { void form.set('translate.mode', 'fulltext') }}>{t('settings.translate.mode.fulltext')}</Button>
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.target.title')}</h3>
      </div>
      <div className={css.settingControl}>
        <select className={css.settingSelect} aria-label={t('settings.translate.target.title')}
          value={translate?.targetLanguage ?? 'auto'} disabled={!snapshot.writable}
          onChange={(event) => { void form.set('translate.targetLanguage', event.currentTarget.value) }}>
          <option value="auto">{t('settings.translate.target.auto')}</option>
          {TARGET_LANGUAGES.map(id => <option key={id} value={id}>{language(id)}</option>)}
        </select>
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.provider.title')}</h3>
      </div>
      <div className={css.settingControl}>
        <select className={css.settingSelect} aria-label={t('settings.translate.provider.title')}
          value={translate?.provider ?? 'google-free'} disabled={!snapshot.writable}
          onChange={(event) => { void form.set('translate.provider', event.currentTarget.value) }}>
          <option value="google-free">{t('settings.translate.provider.google-free')}</option>
          <option value="deepl">{t('settings.translate.provider.deepl')}</option>
        </select>
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.key.title')}</h3>
        <p className={css.settingDesc}>{t('settings.translate.key.warning')}</p>
      </div>
      <div className={css.settingControl}>
        <Input type="password" aria-label={t('settings.translate.key.title')} value={translate?.deeplKey ?? ''}
          disabled={!snapshot.writable}
          onChange={(value) => { void form.set('translate.deeplKey', value) }} />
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
