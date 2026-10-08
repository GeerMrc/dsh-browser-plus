// Official-parity tab body: toolbar (back/forward/reload+Tooltip/address+Go/
// external — official seven controls minus the iframe-only sandbox toggle),
// unknown-address state, failure/error strips, restore overlay, and the
// viewport container the guest mounts into. Styles via ADR-011 styles module.
import { useEffect, useLayoutEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Button,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
  IconLinkOutlineRegular,
  IconRefreshOutlineRegular, Tooltip,
  IconRightUpOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale, PropsRuntime, PropsStore } from '@deepseek-ai/dsh-client-ui-slots'
import type { InjectFace } from '@deepseek-ai/dsh-client-ui-slots'
import type { BrowserPlusInjected, BrowserPlusControllerState } from '../browser/controller.ts'
import { emptyBrowserPlusFrame } from '../browser/frame.ts'
import { currentBrowserPlusTarget, type BrowserPlusTabState } from '../browser/persistence.ts'
import type { BrowserPlusStore } from '../browser/store.ts'
import { browserPlusClasses as css, injectBrowserPlusStyles } from './styles.ts'

const EMPTY_FRAME = emptyBrowserPlusFrame()

/** Degradation card for bridge-less environments (non-desktop profiles, L-5). */
export function BrowserPlusDegradedBody({ t }: PropsLocale<'browserPlus'>): ReactNode {
  return <div style={{ padding: 24 }} role="alert">{t('bridge.unavailable')}</div>
}

/** Body props assembled by the tab seat: runtime + store + locale + inject face. */
export type BrowserPlusBodyProps = PropsRuntime<'sidebar.right.pane.tab'>
  & PropsStore<BrowserPlusStore>
  & PropsLocale<'browserPlus'>
  & InjectFace<BrowserPlusInjected>

/** Render the parity chrome (requires an injected carrier face). */
export function BrowserPlusBody(props: BrowserPlusBodyProps): ReactNode {
  injectBrowserPlusStyles()
  return <ChromeFace {...props} />
}

type ChromeFaceProps = Omit<BrowserPlusInjected, 'keyedHooks'>
  & PropsRuntime<'sidebar.right.pane.tab'>
  & PropsStore<BrowserPlusStore>
  & PropsLocale<'browserPlus'> & {
    /** Framework-synthesized keyed hook for browserState observations. */
    readonly useBrowserState: (key: string) => BrowserPlusControllerState | undefined
  }

function ChromeFace({ mount, loadUrl, restore, goBack, goForward, reload, useBrowserState, useTabInfo, useStore, t, actions }: ChromeFaceProps): ReactNode {
  const { tab } = useTabInfo()
  const saved = useStore(state => state.byTab[tab.id])
  const initial = useRef<BrowserPlusTabState | undefined>(saved)
  const initialUrl = useRef(tab.navigation.params?.url)
  const viewportId = useId()
  const [mountEpoch, setMountEpoch] = useState(0)
  const state = useBrowserState(tab.id)
  const frame = state?.frame ?? EMPTY_FRAME
  const restoreTarget = state === undefined ? currentBrowserPlusTarget(initial.current) : state.restoreTarget
  const target = frame.target ?? restoreTarget
  const [edit, setEdit] = useState<{ readonly revision: number; readonly value: string }>()
  const draft = edit?.revision === (state?.addressRevision ?? 0) ? edit.value : target?.url ?? initialUrl.current ?? ''
  const addressRef = useRef<HTMLInputElement>(null)

  useEffect(() => tab.actions.bindCommands({ refresh: () => { reload(tab.id) } }), [tab.actions, tab.id, reload])

  // T20: a freshly created blank tab (no initial url) puts the caret in the
  // address bar with the draft selected — Cmd+T / guide entry / kind-dispatch
  // paths all create blank tabs; url-carrying tabs leave focus on the page.
  useLayoutEffect(() => {
    if (initialUrl.current === undefined) {
      addressRef.current?.focus()
      addressRef.current?.select()
    }
  }, [])

  useLayoutEffect(() => {
    const hide = mount({
      tabId: tab.id, signal: tab.signal, viewportId, applicationOrigin: window.location.origin,
      initial: initial.current, initialUrl: initialUrl.current,
      openTab: (url) => { tab.actions.openTab('browser', { params: { url }, revealIfOpened: false }) },
    })
    setMountEpoch(value => value + 1)
    return hide
  }, [mount, tab.id, tab.signal, tab.actions, viewportId, actions])

  const unknown = frame.address === 'unknown'
  const externalUrl = unknown ? undefined : target?.url
  const failure = state?.addressFailure
  const error = frame.error
  const submit = (event: FormEvent): void => { event.preventDefault(); loadUrl(tab.id, draft) }

  return (
    <div className={css.root}>
      <form className={css.toolbar} onSubmit={submit}>
        <button type="button" className={css.tool} aria-label={t('back')} title={t('back')} disabled={!frame.canGoBack} onClick={() => { goBack(tab.id) }}><IconChevronLeftOutlineRegular /></button>
        <button type="button" className={css.tool} aria-label={t('forward')} title={t('forward')} disabled={!frame.canGoForward} onClick={() => { goForward(tab.id) }}><IconChevronRightOutlineRegular /></button>
        <Tooltip label={t('reload')} shortcutKeys={tab.refreshShortcut?.keys} side="bottom" delayMs={500}>
          <button type="button" className={css.tool} aria-label={t('reload')} aria-keyshortcuts={tab.refreshShortcut?.aria} disabled={target === undefined || mountEpoch === 0} onClick={() => { reload(tab.id) }}><IconRefreshOutlineRegular /></button>
        </Tooltip>
        <div className={css.addressBox}>
          <input
            ref={addressRef}
            className={[css.address, unknown ? css.addressUnknown : ''].join(' ')}
            value={draft}
            aria-label={t('address.placeholder')}
            placeholder={t('address.placeholder')}
            spellCheck={false}
            onChange={(event) => { setEdit({ revision: state?.addressRevision ?? 0, value: event.currentTarget.value }) }}
          />
          {unknown && <span className={css.addressChanged}>{t('address.changed')}</span>}
          <button type="submit" className={[css.tool, css.addressGo].join(' ')} aria-label={t('go')} title={t('go')}><IconLinkOutlineRegular /></button>
        </div>
        <button type="button" className={css.tool} aria-label={t('external')} title={t('external')} disabled={externalUrl === undefined}
          onClick={externalUrl === undefined ? undefined : () => { window.open(externalUrl, '_blank', 'noopener,noreferrer') }}
        ><IconRightUpOutlineRegular size={14} /></button>
      </form>
      {error !== undefined && <div className={css.failure} role="status">{error.code !== undefined && error.description !== undefined
        ? t('load.failed.detail', { code: String(error.code), description: error.description })
        : t('load.failed')}</div>}
      {failure !== undefined && <div className={css.failure} role="alert">{t(`error.${failure}`)}</div>}
      <div className={css.content} aria-busy={frame.loading}>
        <div id={viewportId} className={css.viewport} aria-label={t('type.label')} />
        {restoreTarget !== undefined && <section className={css.restore} aria-label={t('restore.previous')}>
          <p className={css.restoreLabel}>{t('restore.previous')}</p>
          <p className={css.restoreTitle}>{restoreTarget.title}</p>
          <p className={css.restoreUrl}>{restoreTarget.url}</p>
          <Button variant="primary" size="sm" disabled={mountEpoch === 0} onClick={() => { restore(tab.id) }}>
            {t('restore.action')}
          </Button>
        </section>}
        {restoreTarget === undefined && (target === undefined || frame.loading) && error === undefined && <div className={css.placeholder}>
          <div className={css.start}>{t(target === undefined ? 'start.idle' : 'start.loading')}</div>
        </div>}
      </div>
    </div>
  )
}
