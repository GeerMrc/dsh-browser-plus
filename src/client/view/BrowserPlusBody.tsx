// Scaffold tab body (T13.5): minimal observable face over the carrier stack —
// address input + Go, back/forward/reload, live URL/title/loading/failure, a
// minimal restore button, and the viewport container the guest mounts into.
// Replaced wholesale by the 02-b toolbar pass (T14); inline styles only.
import { useEffect, useLayoutEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import type { PropsLocale, PropsRuntime, PropsStore } from '@deepseek-ai/dsh-client-ui-slots'
import type { InjectFace } from '@deepseek-ai/dsh-client-ui-slots'
import type { BrowserPlusInjected, BrowserPlusControllerState } from '../browser/controller.ts'
import { emptyBrowserPlusFrame } from '../browser/frame.ts'
import { currentBrowserPlusTarget, type BrowserPlusTabState } from '../browser/persistence.ts'
import type { BrowserPlusStore } from '../browser/store.ts'

const EMPTY_FRAME = emptyBrowserPlusFrame()

/** Body props assembled by the tab seat: runtime + store + locale + inject face. */
export type BrowserPlusBodyProps = PropsRuntime<'sidebar.right.pane.tab'>
  & PropsStore<BrowserPlusStore>
  & PropsLocale<'browserPlus'>
  & InjectFace<BrowserPlusInjected>

/** Degradation card for bridge-less environments (non-desktop profiles, L-5). */
export function BrowserPlusDegradedBody({ t }: PropsLocale<'browserPlus'>): ReactNode {
  return <div style={{ padding: 24 }} role="alert">{t('bridge.unavailable')}</div>
}

/** Render the scaffold browsing face (requires an injected carrier face). */
export function BrowserPlusBody(props: BrowserPlusBodyProps): ReactNode {
  const { useTabInfo, useStore, t } = props
  return <ScaffoldFace {...props} />
}

type FaceProps = Omit<BrowserPlusInjected, 'keyedHooks'>
  & PropsRuntime<'sidebar.right.pane.tab'>
  & PropsStore<BrowserPlusStore>
  & PropsLocale<'browserPlus'> & {
    /** Framework-synthesized keyed hook for browserState observations. */
    readonly useBrowserState: (key: string) => BrowserPlusControllerState | undefined
  }

function ScaffoldFace({ mount, loadUrl, restore, goBack, goForward, reload, useBrowserState, useTabInfo, useStore, t }: FaceProps): ReactNode {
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
  const [draft, setDraft] = useState(target?.url ?? initialUrl.current ?? '')
  useEffect(() => { setDraft(target?.url ?? draft) }, [target?.url])
  useEffect(() => tab.actions.bindCommands({ refresh: () => { reload(tab.id) } }), [tab.actions, tab.id, reload])

  useLayoutEffect(() => {
    const hide = mount({
      tabId: tab.id, signal: tab.signal, viewportId, applicationOrigin: window.location.origin,
      initial: initial.current, initialUrl: initialUrl.current,
      openTab: (url) => { tab.actions.openTab('browser', { params: { url }, revealIfOpened: false }) },
    })
    setMountEpoch(value => value + 1)
    return hide
  }, [mount, tab.id, tab.signal, tab.actions, viewportId])

  const failure = state?.addressFailure
  const error = frame.error
  const submit = (event: FormEvent): void => { event.preventDefault(); loadUrl(tab.id, draft) }
  const button = (label: string, onClick: () => void, disabled: boolean) => (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} style={{ margin: '0 2px' }}>{label}</button>
  )
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <form onSubmit={submit} style={{ display: 'flex', gap: 4, padding: 6 }}>
        {button('←', () => { goBack(tab.id) }, !frame.canGoBack)}
        {button('→', () => { goForward(tab.id) }, !frame.canGoForward)}
        {button('⟳', () => { reload(tab.id) }, target === undefined)}
        <input
          value={draft} onChange={event => { setDraft(event.target.value) }} aria-label={t('type.label')}
          style={{ flex: 1, minWidth: 0 }} role="alert" data-failure={failure !== undefined}
        />
        <button type="submit">Go</button>
      </form>
      {failure !== undefined && <div role="alert" style={{ padding: '0 8px', color: '#b00' }}>{t(`error.${failure}`)}</div>}
      {error !== undefined && (
        <div role="alert" style={{ padding: '0 8px', color: '#b00' }}>
          {t('load.failed')}{error.description === undefined ? '' : ` (${error.description})`}
        </div>
      )}
      {restoreTarget !== undefined && frame.target === undefined && (
        <div style={{ padding: 8 }}>
          <div>{t('restore.previous', { title: restoreTarget.title })}</div>
          <button type="button" onClick={() => { restore(tab.id) }}>{t('restore.action')}</button>
        </div>
      )}
      <div
        key={mountEpoch} id={viewportId} aria-busy={frame.loading}
        style={{ flex: '1 1 auto', minHeight: 0, borderTop: '0.5px solid rgba(0,0,0,.1)' }}
      />
    </div>
  )
}
