/** Settings section body: About, translate group (enabled/mode/target/provider/key), reset. */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { Button, IconQuestionOutlineRegular, Input, SegmentedControl, Switch, Toast, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { BrowserPlusSaveToastInjected, BrowserPlusSettingsInjected } from '../settings.ts'
import type { BrowserPlusKey } from '../locales.ts'
import { browserPlusClasses as css, injectBrowserPlusStyles } from './styles.ts'

/** Build-time version injected by esbuild define; '' in unbundled tests. */
declare const __BROWSER_PLUS_VERSION__: string | undefined

/** Leaf fields under the translate section the reset row clears. */
const RESET_FIELDS = ['enabled', 'autoTranslateOnLoad', 'mode', 'targetLanguage', 'provider', 'deeplKey', 'llmModel'] as const

/**
 * Write one translate field through the save notice. ConfigForm.set takes a
 * single top-level segment, so a dotted string would reach the Host as a
 * literal key that never resolves volatile (E-9); nested fields must mutate
 * by multi-segment path.
 */
const setTranslateField = (commit: BrowserPlusSettingsSectionProps['commit'], field: (typeof RESET_FIELDS)[number], value: unknown): void => {
  void commit([{ op: 'set', path: ['translate', field], value }])
}

/** Inline row hint (T43, websearch rhythm): an ⓘ button whose tooltip carries the copy. */
function InfoHint({ label }: { label: string }): ReactNode {
  return <Tooltip label={label} side="bottom" delayMs={400} maxWidth={320}>
    <button type="button" className={css.infoButton} aria-label={label}><span className={css.infoIcon} aria-hidden><IconQuestionOutlineRegular /></span></button>
  </Tooltip>
}

/** Explicit target languages offered beyond 'auto' (labels are locale-owned). */
const TARGET_LANGUAGES = ['zh-CN', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'ru', 'pt', 'it'] as const

/**
 * DeepL key input staging its value locally until blur, never per keystroke
 * (T48: one Toast per committed value). Switching the provider unmounts this
 * component without firing blur, so the unmount cleanup commits a
 * still-pending draft through latest refs.
 */
function StagedKeyInput({ label, servedKey, commit, disabled }: {
  label: string
  servedKey: string
  commit: BrowserPlusSettingsSectionProps['commit']
  disabled: boolean
}): ReactNode {
  const [keyDraft, setKeyDraft] = useState<string | null>(null)
  const draftRef = useRef({ draft: keyDraft, served: servedKey })
  draftRef.current = { draft: keyDraft, served: servedKey }
  const commitRef = useRef(commit)
  commitRef.current = commit
  const commitKeyDraft = useCallback((draft: string, served: string): void => {
    if (draft !== served) void commitRef.current([{ op: 'set', path: ['translate', 'deeplKey'], value: draft }])
  }, [])
  useEffect(() => () => {
    const { draft, served } = draftRef.current
    if (draft !== null) commitKeyDraft(draft, served)
  }, [commitKeyDraft])
  // The real Input passes native attributes through, so onChange receives the
  // DOM ChangeEvent, never a bare string (E-11: the old per-keystroke write
  // shipped the event object itself as the deeplKey value).
  return <Input type="password" aria-label={label} value={keyDraft ?? servedKey} disabled={disabled}
    onBlur={() => {
      const { draft, served } = draftRef.current
      setKeyDraft(null)
      commitKeyDraft(draft ?? served, served)
    }}
    onChange={(event) => { setKeyDraft(event.currentTarget.value) }} />
}

/** Section props: shell owner share + locale face + served form. */
export type BrowserPlusSettingsSectionProps = PropsRuntime<'settings.section'>
  & PropsLocale<'browserPlus'>
  & InjectFace<BrowserPlusSettingsInjected>

/** Save toast props: shell overlay share + locale face + shared mutation face. */
export type BrowserPlusSaveToastProps = PropsRuntime<'shell.overlay'>
  & PropsLocale<'browserPlus'>
  & InjectFace<BrowserPlusSaveToastInjected>

/** Render the settings rows (About / translate group / reset). */
export function BrowserPlusSettingsSection({ t, form, loadModels, useMutation, commit }: BrowserPlusSettingsSectionProps): ReactNode {
  injectBrowserPlusStyles()
  // Arrow wrappers, never bare method references: the real ConfigForm's
  // getSnapshot/subscribe are prototype methods reading `this` (E-8 — a bare
  // form.getSnapshot crashed the section against the live controller).
  const snapshot = useSyncExternalStore(
    (onStoreChange) => form.subscribe(onStoreChange),
    () => form.getSnapshot(),
  )
  // The renderer binds the shared save-notice store into this hook (T48).
  const busy = useMutation(state => state.busy)
  const translate = snapshot.value?.translate
  const [models, setModels] = useState<readonly { value: string; label: string }[] | undefined>(undefined)
  useEffect(() => { void loadModels().then(loaded => { setModels(loaded) }, () => { setModels([]) }) }, [loadModels])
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
        <h3 className={css.settingTitle}>{t('settings.translate.title')}<InfoHint label={t('settings.translate.description')} /></h3>
      </div>
      <div className={css.settingControl}>
        <Switch
          label={t('settings.translate.title')}
          checked={translate?.enabled ?? true}
          disabled={!snapshot.writable || busy}
          onChange={(next) => { setTranslateField(commit, 'enabled', next) }}
        />
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.mode.title')}<InfoHint label={t('settings.translate.mode.hint')} /></h3>
      </div>
      <div className={css.settingControl}>
        <SegmentedControl
          id="bp-translate-mode"
          label={t('settings.translate.mode.title')}
          value={translate?.mode === 'bilingual' ? 'bilingual' : 'fulltext'}
          options={[
            { value: 'fulltext' as const, label: t('settings.translate.mode.fulltext') },
            { value: 'bilingual' as const, label: t('settings.translate.mode.bilingual') },
          ]}
          disabled={!snapshot.writable || busy}
          onChange={(next) => { setTranslateField(commit, 'mode', next) }}
        />
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.target.title')}<InfoHint label={t('settings.translate.target.hint')} /></h3>
      </div>
      <div className={css.settingControl}>
        <select className={css.settingSelect} aria-label={t('settings.translate.target.title')}
          value={translate?.targetLanguage ?? 'auto'} disabled={!snapshot.writable || busy}
          onChange={(event) => { setTranslateField(commit, 'targetLanguage', event.currentTarget.value) }}>
          <option value="auto" title={t('settings.translate.target.auto')}>{t('settings.translate.target.auto')}</option>
          {TARGET_LANGUAGES.map(id => <option key={id} value={id}>{language(id)}</option>)}
        </select>
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.provider.title')}<InfoHint label={t('settings.translate.provider.hint')} /></h3>
      </div>
      <div className={css.settingControl}>
        <select className={css.settingSelect} aria-label={t('settings.translate.provider.title')}
          value={translate?.provider ?? 'auto'} disabled={!snapshot.writable || busy}
          onChange={(event) => { setTranslateField(commit, 'provider', event.currentTarget.value) }}>
          <option value="auto" title={t('settings.translate.provider.auto')}>{t('settings.translate.provider.auto.short')}</option>
          <option value="google-free" title={t('settings.translate.provider.google-free')}>{t('settings.translate.provider.google-free.short')}</option>
          <option value="bing-free" title={t('settings.translate.provider.bing-free')}>{t('settings.translate.provider.bing-free.short')}</option>
          <option value="deepl" title={t('settings.translate.provider.deepl')}>{t('settings.translate.provider.deepl.short')}</option>
          <option value="dsh-llm" title={t('settings.translate.provider.dsh-llm')}>{t('settings.translate.provider.dsh-llm.short')}</option>
        </select>
      </div>
    </section>
    {translate?.provider === 'dsh-llm' ? <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.model.title')}</h3>
        <p className={css.settingDesc}>{models !== undefined && models.length === 0 ? t('settings.translate.model.hint') : t('settings.translate.model.cost')}</p>
      </div>
      <div className={css.settingControl}>
        <select className={css.settingSelect} aria-label={t('settings.translate.model.title')}
          value={translate?.llmModel ?? ''} disabled={!snapshot.writable || busy || models === undefined || models.length === 0}
          onChange={(event) => { setTranslateField(commit, 'llmModel', event.currentTarget.value) }}>
          <option value="">{t('settings.translate.model.unset')}</option>
          {(models ?? []).map(model => <option key={model.value} value={model.value} title={model.label}>{model.label}</option>)}
        </select>
      </div>
    </section> : null}
    {translate?.provider === 'deepl' ? <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.key.title')}<InfoHint label={t('settings.translate.key.warning')} /></h3>
      </div>
      <div className={css.settingControl}>
        <StagedKeyInput label={t('settings.translate.key.title')} servedKey={translate?.deeplKey ?? ''}
          commit={commit} disabled={!snapshot.writable || busy} />
      </div>
    </section> : null}
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.reset.title')}</h3>
        <p className={css.settingDesc}>{t('settings.reset.description')}</p>
      </div>
      <div className={css.settingControl}>
        <Button variant="outline" size="sm" disabled={!snapshot.writable || busy} onClick={() => {
          void commit(RESET_FIELDS.map(field => ({ op: 'unset' as const, path: ['translate', field] })))
        }}>
          {t('settings.reset.action')}
        </Button>
      </div>
    </section>
  </div>)
}

/**
 * Keep the save outcome visible after the settings panel closes (T48,
 * official session-log UploadToast parity): sequence keys the remount so a
 * repeat save restarts the hold-and-fade cycle, and onDone rides dismissal.
 * @param props - bound mutation hook, dismissal, and localized copy.
 * @returns the current toast, or nothing.
 */
export function BrowserPlusSaveToast({ useMutation, dismiss, t }: BrowserPlusSaveToastProps): ReactNode {
  const state = useMutation(value => value)
  if (state.notice === null) return null
  return <Toast key={state.sequence} text={t(state.notice === 'saved' ? 'settings.feedback.saved' : 'settings.feedback.failed')} onDone={dismiss}
    {...state.notice === 'saved' ? { tone: 'success' as const } : {}} />
}
