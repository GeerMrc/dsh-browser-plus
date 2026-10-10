/** Settings section body: About, the translation group (enabled/mode/target/provider/key), the page-size group (object + conditional size row), reset. */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { Button, IconChevronDownOutlineRegular, IconQuestionOutlineRegular, Input, SegmentedControl, Switch, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { BrowserPlusSettingsInjected } from '../settings.ts'
import type { BrowserPlusKey } from '../locales.ts'
import { browserPlusClasses as css, injectBrowserPlusStyles } from './styles.ts'

/** Build-time version injected by esbuild define; '' in unbundled tests. */
declare const __BROWSER_PLUS_VERSION__: string | undefined

/** Leaf fields under the translate section the reset row clears. */
const RESET_FIELDS = ['enabled', 'autoTranslateOnLoad', 'mode', 'targetLanguage', 'provider', 'deeplKey', 'llmModel'] as const

/** Rows that can carry a save hint (each translate field, the size rows, the reset row itself). */
type FeedbackField = (typeof RESET_FIELDS)[number] | 'web-language' | 'bookmark-display' | 'viewport-mobile' | 'viewport-pad' | 'reset'

/** Auto-dismiss cadence for the inline save hint (R7, websearch paradigm). */
const AUTO_CLEAR_FEEDBACK_MS = 1500

/** One save hint: which row changed and how the write settled. */
interface SaveFeedback {
  readonly field: FeedbackField
  readonly status: 'saved' | 'failed'
}

/**
 * Auto-dismiss the inline save hint after 1.5s (websearch
 * useAutoClearFeedback cadence — one shared slot, latest write wins).
 */
function useAutoClearFeedback(): [SaveFeedback | undefined, (value: SaveFeedback | undefined) => void] {
  const [feedback, setFeedback] = useState<SaveFeedback | undefined>(undefined)
  useEffect(() => {
    if (feedback === undefined) return
    const timer = setTimeout(() => setFeedback(undefined), AUTO_CLEAR_FEEDBACK_MS)
    return () => clearTimeout(timer)
  }, [feedback])
  return [feedback, setFeedback]
}

/** Inline row hint (T43, websearch rhythm): an ⓘ button whose tooltip carries the copy. */
function InfoHint({ label }: { label: string }): ReactNode {
  return <Tooltip label={label} side="bottom" delayMs={400} maxWidth={320}>
    <button type="button" className={css.infoButton} aria-label={label}><span className={css.infoIcon} aria-hidden><IconQuestionOutlineRegular /></span></button>
  </Tooltip>
}

/**
 * The inline save hint (R7, websearch paradigm): quiet 12px copy after the
 * changed row's title — success green for saved, error red for failed —
 * auto-cleared by the owner's hook. Renders nothing for other rows.
 */
function SaveFeedbackHint({ feedback, field, t }: {
  feedback: SaveFeedback | undefined
  field: FeedbackField
  t: (key: BrowserPlusKey) => string
}): ReactNode {
  if (feedback?.field !== field) return null
  return <span role="status" className={feedback.status === 'saved' ? css.saveSaved : css.saveFailed}>
    {t(feedback.status === 'saved' ? 'settings.feedback.saved' : 'settings.feedback.failed')}
  </span>
}

/** Leaf fields under the viewport section the reset row clears. */
const VIEWPORT_FIELDS = ['mobileWidth', 'mobileHeight', 'padWidth', 'padHeight'] as const

/** One device-size row: staged width/height inputs committing as one atomic pair on blur. */
function StagedSizeRow({ title, width, height, onCommit, disabled, label, hint }: {
  title: string
  width: number
  height: number
  onCommit: (width: number, height: number) => void
  disabled: boolean
  label: string
  hint: ReactNode
}): ReactNode {
  const [draft, setDraft] = useState<{ width: string; height: string } | undefined>(undefined)
  // Latest-value refs: the unmount cleanup must read the CURRENT draft, not
  // the first render's closure (the StagedKeyInput lesson — a [] -deps effect
  // captures stale state otherwise).
  const draftRef = useRef(draft)
  draftRef.current = draft
  const lastRef = useRef({ width, height })
  lastRef.current = { width, height }
  const commitRef = useRef(onCommit)
  commitRef.current = onCommit
  const flush = (): void => {
    const current = draftRef.current
    draftRef.current = undefined
    setDraft(undefined)
    if (current === undefined) return
    const width = Number.parseInt(current.width, 10)
    const height = Number.parseInt(current.height, 10)
    if (Number.isNaN(width) || Number.isNaN(height)) return
    if (width !== lastRef.current.width || height !== lastRef.current.height) commitRef.current(width, height)
  }
  useEffect(() => () => { flush() }, []) // unmount without blur still commits a pending pair
  return <section className={css.setting}>
    <div>
      <h3 className={css.settingTitle}>{title}{hint}</h3>
    </div>
    <div className={css.settingControl}>
      {/* Official SettingsValueField precedent: text + inputMode numeric — no
          native spinner, and the narrow class fits the 4-digit schema cap. */}
      <Input type="text" inputMode="numeric" className={css.settingNumber} aria-label={`${label} w`} value={draft?.width ?? String(width)} disabled={disabled}
        onBlur={flush}
        onChange={(event) => { setDraft({ width: event.currentTarget.value, height: draft?.height ?? String(lastRef.current.height) }) }} />
      <span style={{ margin: '0 4px' }}>×</span>
      <Input type="text" inputMode="numeric" className={css.settingNumber} aria-label={`${label} h`} value={draft?.height ?? String(height)} disabled={disabled}
        onBlur={flush}
        onChange={(event) => { setDraft({ width: draft?.width ?? String(lastRef.current.width), height: event.currentTarget.value }) }} />
    </div>
  </section>
}

/** Explicit target languages offered beyond 'auto' (labels are locale-owned). */
const TARGET_LANGUAGES = ['zh-CN', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'ru', 'pt', 'it'] as const

/**
 * DeepL key input staging its value locally until blur, never per keystroke
 * (one save hint per committed value). Switching the provider unmounts this
 * component without firing blur, so the unmount cleanup commits a
 * still-pending draft through latest refs.
 */
function StagedKeyInput({ label, servedKey, onCommitDraft, disabled }: {
  label: string
  servedKey: string
  onCommitDraft: (draft: string) => void
  disabled: boolean
}): ReactNode {
  const [keyDraft, setKeyDraft] = useState<string | null>(null)
  const draftRef = useRef({ draft: keyDraft, served: servedKey })
  draftRef.current = { draft: keyDraft, served: servedKey }
  const commitRef = useRef(onCommitDraft)
  commitRef.current = onCommitDraft
  const commitKeyDraft = useCallback((draft: string, served: string): void => {
    if (draft !== served) commitRef.current(draft)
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

/** Render the settings rows (About / translate group / reset). */
export function BrowserPlusSettingsSection({ t, form, loadModels }: BrowserPlusSettingsSectionProps): ReactNode {
  injectBrowserPlusStyles()
  // Arrow wrappers, never bare method references: the real ConfigForm's
  // getSnapshot/subscribe are prototype methods reading `this` (E-8 — a bare
  // form.getSnapshot crashed the section against the live controller).
  const snapshot = useSyncExternalStore(
    (onStoreChange) => form.subscribe(onStoreChange),
    () => form.getSnapshot(),
  )
  // Inline save hint (R7): one shared slot, latest write wins, 1.5s auto-clear.
  const [feedback, setFeedback] = useAutoClearFeedback()
  /**
   * Commit one atomic mutation and report its settlement on the owning row —
   * a Host refusal (mutate false) and a transport failure (reject) both
   * report failed, while refused values roll back through the form's
   * recovery read. Nested fields must mutate by multi-segment path (E-9):
   * ConfigForm.set takes a single top-level segment.
   */
  const commitOps = (field: FeedbackField, ops: readonly { op: 'set' | 'unset'; path: readonly string[]; value?: unknown }[]): void => {
    void form.mutate(ops).then(
      ok => { setFeedback({ field, status: ok ? 'saved' : 'failed' }) },
      () => { setFeedback({ field, status: 'failed' }) },
    )
  }
  const setTranslateField = (field: (typeof RESET_FIELDS)[number], value: unknown): void => {
    commitOps(field, [{ op: 'set', path: ['translate', field], value }])
  }
  const translate = snapshot.value?.translate
  const [models, setModels] = useState<readonly { value: string; label: string }[] | undefined>(undefined)
  useEffect(() => { void loadModels().then(loaded => { setModels(loaded) }, () => { setModels([]) }) }, [loadModels])
  const version = typeof __BROWSER_PLUS_VERSION__ === 'string' ? __BROWSER_PLUS_VERSION__ : ''
  const language = (id: string): string => t(`language.${id}` as BrowserPlusKey)
  const [sizeObject, setSizeObject] = useState<'default' | 'mobile' | 'pad'>('default')
  // T58: websearch-pattern fold cards — per-category state, default collapsed,
  // content conditionally rendered (no accordion).
  const [translateOpen, setTranslateOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const viewportNode = snapshot.value?.viewport
  return (<div>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.about.title')}</h3>
        <p className={css.settingDesc}>{t('settings.about.description')} {t('settings.version', { version })}</p>
      </div>
    </section>
    <section className={css.categoryCard}>
      <button type="button" className={css.categoryHead} aria-expanded={translateOpen} onClick={() => { setTranslateOpen(value => !value) }}>
        <span className={css.categoryTitle}>{t('settings.group.translate')}</span>
        <span className={css.categoryChevron} aria-hidden style={{ transform: translateOpen ? 'rotate(180deg)' : 'none' }}><IconChevronDownOutlineRegular /></span>
      </button>
      {translateOpen ? <>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.title')}<InfoHint label={t('settings.translate.description')} /><SaveFeedbackHint feedback={feedback} field="enabled" t={t} /></h3>
      </div>
      <div className={css.settingControl}>
        <Switch
          label={t('settings.translate.title')}
          checked={translate?.enabled ?? true}
          disabled={!snapshot.writable}
          onChange={(next) => { setTranslateField('enabled', next) }}
        />
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.mode.title')}<InfoHint label={t('settings.translate.mode.hint')} /><SaveFeedbackHint feedback={feedback} field="mode" t={t} /></h3>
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
          disabled={!snapshot.writable}
          onChange={(next) => { setTranslateField('mode', next) }}
        />
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.target.title')}<InfoHint label={t('settings.translate.target.hint')} /><SaveFeedbackHint feedback={feedback} field="targetLanguage" t={t} /></h3>
      </div>
      <div className={css.settingControl}>
        <select className={css.settingSelect} aria-label={t('settings.translate.target.title')}
          value={translate?.targetLanguage ?? 'auto'} disabled={!snapshot.writable}
          onChange={(event) => { setTranslateField('targetLanguage', event.currentTarget.value) }}>
          <option value="auto" title={t('settings.translate.target.auto')}>{t('settings.translate.target.auto')}</option>
          {TARGET_LANGUAGES.map(id => <option key={id} value={id}>{language(id)}</option>)}
        </select>
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.provider.title')}<InfoHint label={t('settings.translate.provider.hint')} /><SaveFeedbackHint feedback={feedback} field="provider" t={t} /></h3>
      </div>
      <div className={css.settingControl}>
        <select className={css.settingSelect} aria-label={t('settings.translate.provider.title')}
          value={translate?.provider ?? 'auto'} disabled={!snapshot.writable}
          onChange={(event) => { setTranslateField('provider', event.currentTarget.value) }}>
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
        <h3 className={css.settingTitle}>{t('settings.translate.model.title')}<SaveFeedbackHint feedback={feedback} field="llmModel" t={t} /></h3>
        <p className={css.settingDesc}>{models !== undefined && models.length === 0 ? t('settings.translate.model.hint') : t('settings.translate.model.cost')}</p>
      </div>
      <div className={css.settingControl}>
        <select className={css.settingSelect} aria-label={t('settings.translate.model.title')}
          value={translate?.llmModel ?? ''} disabled={!snapshot.writable || models === undefined || models.length === 0}
          onChange={(event) => { setTranslateField('llmModel', event.currentTarget.value) }}>
          <option value="">{t('settings.translate.model.unset')}</option>
          {(models ?? []).map(model => <option key={model.value} value={model.value} title={model.label}>{model.label}</option>)}
        </select>
      </div>
    </section> : null}
    {translate?.provider === 'deepl' ? <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.translate.key.title')}<InfoHint label={t('settings.translate.key.warning')} /><SaveFeedbackHint feedback={feedback} field="deeplKey" t={t} /></h3>
      </div>
      <div className={css.settingControl}>
        <StagedKeyInput label={t('settings.translate.key.title')} servedKey={translate?.deeplKey ?? ''}
          onCommitDraft={(draft) => { setTranslateField('deeplKey', draft) }} disabled={!snapshot.writable} />
      </div>
    </section> : null}
      </> : null}
    </section>
    <section className={css.categoryCard}>
      <button type="button" className={css.categoryHead} aria-expanded={userOpen} onClick={() => { setUserOpen(value => !value) }}>
        <span className={css.categoryTitle}>{t('settings.group.user')}</span>
        <span className={css.categoryChevron} aria-hidden style={{ transform: userOpen ? 'rotate(180deg)' : 'none' }}><IconChevronDownOutlineRegular /></span>
      </button>
      {userOpen ? <>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.user.bookmarkDisplay')}<SaveFeedbackHint feedback={feedback} field="bookmark-display" t={t} /></h3>
      </div>
      <div className={css.settingControl}>
        <select className={css.settingSelect} aria-label={t('settings.user.bookmarkDisplay')}
          value={snapshot.value?.web?.bookmarkDisplay === 'bar' ? 'bar' : 'menu'} disabled={!snapshot.writable}
          onChange={(event) => { commitOps('bookmark-display', [{ op: 'set', path: ['web', 'bookmarkDisplay'], value: event.currentTarget.value }]) }}>
          <option value="menu">{t('settings.user.bookmarkDisplay.menu')}</option>
          <option value="bar">{t('settings.user.bookmarkDisplay.bar')}</option>
        </select>
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.web.language.title')}<InfoHint label={t('settings.web.language.hint')} /><SaveFeedbackHint feedback={feedback} field="web-language" t={t} /></h3>
      </div>
      <div className={css.settingControl}>
        <select className={css.settingSelect} aria-label={t('settings.web.language.title')}
          value={snapshot.value?.web?.language ?? ''} disabled={!snapshot.writable}
          onChange={(event) => { commitOps('web-language', [{ op: 'set', path: ['web', 'language'], value: event.currentTarget.value }]) }}>
          <option value="">{t('settings.web.language.auto')}</option>
          <option value="zh-CN">zh-CN</option>
          <option value="en">en</option>
          <option value="ja">ja</option>
          <option value="ko">ko</option>
          <option value="fr">fr</option>
          <option value="de">de</option>
          <option value="es">es</option>
          <option value="ru">ru</option>
        </select>
      </div>
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.viewport.object')}</h3>
      </div>
      <div className={css.settingControl}>
              <select className={css.settingSelect} aria-label={t('settings.group.viewport')}
        value={sizeObject} disabled={!snapshot.writable}
        onChange={(event) => {
          // Ternary parser widened with the union: a stale binary parser here
          // would silently snap the default option back to mobile (stage-2 note).
          const value = event.currentTarget.value
          setSizeObject(value === 'mobile' ? 'mobile' : value === 'pad' ? 'pad' : 'default')
        }}>
        <option value="default">{t('settings.viewport.default')}</option>
        <option value="mobile">{t('toolbar.viewport.mobile')}</option>
        <option value="pad">{t('toolbar.viewport.pad')}</option>
      </select>
      </div>
    </section>
    {/* Conditional branch, not a reused row: switching the object UNMOUNTS the
        current row — its cleanup flushes a pending draft to the right fields
        before the new object's row mounts (a reused row would leak the draft
        across objects). */}
    {translate !== undefined && sizeObject === 'mobile' ? <StagedSizeRow title={t('settings.viewport.mobile.title')}
      label={t('settings.viewport.mobile.title')}
      hint={<SaveFeedbackHint feedback={feedback} field="viewport-mobile" t={t} />}
      width={viewportNode?.mobileWidth ?? 390} height={viewportNode?.mobileHeight ?? 844}
      disabled={!snapshot.writable}
      onCommit={(width, height) => {
        commitOps('viewport-mobile', [
          { op: 'set', path: ['viewport', 'mobileWidth'], value: width },
          { op: 'set', path: ['viewport', 'mobileHeight'], value: height },
        ])
      }} /> : null}
    {translate !== undefined && sizeObject === 'pad' ? <StagedSizeRow title={t('settings.viewport.pad.title')}
      label={t('settings.viewport.pad.title')}
      hint={<SaveFeedbackHint feedback={feedback} field="viewport-pad" t={t} />}
      width={viewportNode?.padWidth ?? 820} height={viewportNode?.padHeight ?? 1180}
      disabled={!snapshot.writable}
      onCommit={(width, height) => {
        commitOps('viewport-pad', [
          { op: 'set', path: ['viewport', 'padWidth'], value: width },
          { op: 'set', path: ['viewport', 'padHeight'], value: height },
        ])
      }} /> : null}
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.user.data.title')}<InfoHint label={t('settings.user.data.hint')} /></h3>
      </div>
    </section>
      </> : null}
    </section>
    <section className={css.setting}>
      <div>
        <h3 className={css.settingTitle}>{t('settings.reset.title')}<SaveFeedbackHint feedback={feedback} field="reset" t={t} /></h3>
        <p className={css.settingDesc}>{t('settings.reset.description')}</p>
      </div>
      <div className={css.settingControl}>
        <Button variant="outline" size="sm" disabled={!snapshot.writable} onClick={() => {
          commitOps('reset', [
            ...RESET_FIELDS.map(field => ({ op: 'unset' as const, path: ['translate', field] })),
            { op: 'unset' as const, path: ['web', 'language'] },
            { op: 'unset' as const, path: ['web', 'bookmarkDisplay'] },
            ...VIEWPORT_FIELDS.map(field => ({ op: 'unset' as const, path: ['viewport', field] })),
          ])
        }}>
          {t('settings.reset.action')}
        </Button>
      </div>
    </section>
  </div>)
}
