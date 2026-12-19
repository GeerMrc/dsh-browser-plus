// Official-parity tab body: toolbar (back/forward/reload+Tooltip/address+Go/
// external — official seven controls minus the iframe-only sandbox toggle),
// unknown-address state, failure/error strips, restore overlay, and the
// viewport container the guest mounts into. Styles via ADR-011 styles module.
import { useEffect, useLayoutEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Button,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
  IconFolderCloseRegular,
  IconGlobeOutlineRegular,
  IconLinkOutlineRegular,
  IconRefreshOutlineRegular, Menu, Tooltip,
  IconRightUpOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale, PropsRuntime, PropsStore } from '@deepseek-ai/dsh-client-ui-slots'
import type { InjectFace } from '@deepseek-ai/dsh-client-ui-slots'
import type { BrowserPlusInjected, BrowserPlusControllerState } from '../browser/controller.ts'
import { emptyBrowserPlusFrame } from '../browser/frame.ts'
import { buildBrowserPlusMenuEntries, clampFlyoutRectSized, clampPointIntoRect, type BrowserPlusHostPoint } from '../browser/menu.ts'
import { currentBrowserPlusTarget, type BrowserPlusTabState } from '../browser/persistence.ts'
import type { BrowserPlusStore } from '../browser/store.ts'
import { parseBrowserAddress } from '../browser/url.ts'
import type { BrowserPlusKey } from '../locales.ts'
import { openExternalWindow } from './external.ts'
import { browserPlusClasses as css, browserPlusMetrics, injectBrowserPlusStyles } from './styles.ts'
import { nextViewportMode, type BrowserPlusViewportMode } from '../browser/viewport.ts'
import { IconMonitor, IconSmartphone, IconTablet, IconStarOutline, IconStarFilled } from './device-icons.tsx'
import { bookmarkPathOf, containsUrl, flattenBookmarks, flattenFolders, type BrowserPlusBookmarkNode } from '../bookmarks.ts'
import { bookmarkDisplayStore } from '../bookmark-display.ts'
import { translateEnabledStore } from '../translate-enabled.ts'
import { BookmarkManager } from './BookmarkManager.tsx'

const EMPTY_FRAME = emptyBrowserPlusFrame()

/** Explicit target languages with locale-owned display names (T34 selector parity). */
const TARGET_LANGUAGE_IDS = ['zh-CN', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'ru', 'pt', 'it']

/** Degradation card for bridge-less environments (non-desktop profiles, L-5). */
export function BrowserPlusDegradedBody({ t }: PropsLocale<'browserPlus'>): ReactNode {
  return <div style={{ padding: 24 }} role="alert">{t('bridge.unavailable')}</div>
}

/** Body props assembled by the tab seat: runtime + store + locale + inject face. */
export type BrowserPlusBodyProps = PropsRuntime<'sidebar.right.pane.tab'>
  & PropsStore<BrowserPlusStore>
  & PropsLocale<'browserPlus'>
  & InjectFace<BrowserPlusInjected>

/** Chrome-bar rhythm (R12/R15): a bookmark shows its NOTE when present
 * (the user's own words beat a page title), else the title — at most 10
 * characters with an ellipsis. The hover label puts note/title/URL each on
 * its own line: the official Tooltip bubble styles white-space pre-line, so
 * newline separators render as line breaks and overflow-wrap folds a URL
 * that still exceeds the bubble's half-viewport cap. */
function bookmarkShortLabel(node: { title: string; url?: string; note?: string }): string {
  const base = node.note !== undefined && node.note !== '' ? node.note : node.title
  return base.length > 10 ? `${base.slice(0, 10)}…` : base
}
function bookmarkHoverLabel(node: { title: string; url?: string; note?: string }, path = ''): string {
  const parts = [path, node.note ?? '', node.title, node.url ?? '']
  return parts.filter(part => part !== '').join('\n')
}

/** The shared flyout panel: estimate-first placement (deterministic in
 * happy-dom where offsetWidth is 0), then a pre-paint pass re-clamps with the
 * MEASURED size — content-fit width without the R20 drift, and the cascade
 * flip decided by the real width (plan-021 T66). */
function BarDropPanel({ spec, rowCount, children }: {
  spec: { kind: 'below'; x: number; y: number } | { kind: 'beside'; rowLeft: number; rowRight: number; rowTop: number }
  rowCount: number
  children: ReactNode
}): ReactNode {
  const ref = useRef<HTMLDivElement>(null)
  const [placed, setPlaced] = useState<{ readonly left: number; readonly top: number } | undefined>(undefined)
  // Estimate geometry consumes the shared metrics (R22-4): the width ceiling
  // and the row-height derivation must stay glued to the cssText they match.
  const estimateHeight = (): number => rowCount * browserPlusMetrics.barDropRowHeight + browserPlusMetrics.barDropPanelPad
  const positionOf = (width: number, height: number): { left: number; top: number } => {
    const viewport = { width: window.innerWidth, height: window.innerHeight }
    if (spec.kind === 'below') {
      const { left, top } = clampFlyoutRectSized(spec.x, spec.y, width, height, viewport)
      return { left, top }
    }
    const x = spec.rowRight + 4 + width <= viewport.width - 8 ? spec.rowRight + 4 : spec.rowLeft - 4 - width
    const { left, top } = clampFlyoutRectSized(x, spec.rowTop, width, height, viewport)
    return { left, top }
  }
  const estimate = positionOf(browserPlusMetrics.barDropMaxWidth, estimateHeight())
  useLayoutEffect(() => {
    const el = ref.current
    if (el === null) return
    const apply = (): void => {
      const width = el.offsetWidth || browserPlusMetrics.barDropMaxWidth
      const height = el.offsetHeight || estimateHeight()
      const next = positionOf(width, height)
      // Settle guard: identical placement must not re-set (the ResizeObserver
      // fires once on observe; value-identical updates would loop).
      setPlaced(previous => previous !== undefined && previous.left === next.left && previous.top === next.top ? previous : next)
    }
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(el)
    return () => { observer.disconnect() }
  }, [spec.kind, spec.kind === 'below' ? spec.x : spec.rowLeft, spec.kind === 'below' ? spec.y : spec.rowRight, spec.kind === 'beside' ? spec.rowTop : 0, rowCount])
  const { left, top } = placed ?? estimate
  return <div ref={ref} className={css.barDrop} role="menu" style={{ left, top, ...(placed === undefined ? { visibility: 'hidden' } : {}) }}>{children}</div>
}

/** One bar-dropdown row set: subtree bookmarks with RELATIVE paths; EMPTY
 * subfolders stay visible as disabled rows; an all-empty folder shows the
 * localized empty note — never a blank popup. */
function barFolderItems(folder: { children?: readonly BrowserPlusBookmarkNode[] } | undefined, emptyLabel: string | undefined): readonly { id: string; label: string; shortLabel?: string; disabled?: boolean }[] {
  const items: { id: string; label: string; shortLabel?: string; disabled?: boolean }[] = []
  for (const child of folder?.children ?? []) {
    if (child.kind === 'bookmark' && child.url !== undefined) {
      items.push({ id: child.id, label: `${child.title} — ${child.url}`, shortLabel: bookmarkShortLabel(child) })
    } else if (child.kind === 'folder') {
      const rows = flattenBookmarks({ root: { ...child, children: child.children ?? [] } })
      if (rows.length === 0) items.push({ id: `__empty:${child.id}`, label: child.title, disabled: true })
      else for (const row of rows) {
        const node = findNodeById({ root: child }, row.id)
        items.push({ id: row.id, label: `${child.title} / ${row.label}`, ...(node === undefined ? {} : { shortLabel: bookmarkShortLabel(node) }) })
      }
    }
  }
  if (items.length === 0) items.push({ id: '__none', label: emptyLabel ?? '—', disabled: true })
  return items
}

/** Locate one node by id anywhere in the tree (dropdown hover tooltips). */
function findNodeById(state: { root: BrowserPlusBookmarkNode }, id: string): BrowserPlusBookmarkNode | undefined {
  const walk = (node: BrowserPlusBookmarkNode): BrowserPlusBookmarkNode | undefined => {
    for (const child of node.children ?? []) {
      if (child.id === id) return child
      const deep = walk(child)
      if (deep !== undefined) return deep
    }
    return undefined
  }
  return walk(state.root)
}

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

function ChromeFace({ mount, loadUrl, restore, goBack, goForward, reload, toggleTranslate, restoreOriginal, setViewportMode, clearSiteData, onContextMenu, navShortcut, bookmarks, useBrowserState, useTabInfo, useStore, t, actions }: ChromeFaceProps): ReactNode {
  const { tab } = useTabInfo()
  const saved = useStore(state => state.byTab[tab.id])
  const initial = useRef<BrowserPlusTabState | undefined>(saved)
  const initialUrl = useRef(tab.navigation.params?.url)
  const initialIsolated = useRef(tab.navigation.params?.isolated === true)
  const viewportId = useId()
  const [mountEpoch, setMountEpoch] = useState(0)
  const state = useBrowserState(tab.id)
  const frame = state?.frame ?? EMPTY_FRAME
  const restoreTarget = state === undefined ? currentBrowserPlusTarget(initial.current) : state.restoreTarget
  const target = frame.target ?? restoreTarget
  const [edit, setEdit] = useState<{ readonly revision: number; readonly value: string }>()
  const draft = edit?.revision === (state?.addressRevision ?? 0) ? edit.value : target?.url ?? initialUrl.current ?? ''
  const addressRef = useRef<HTMLInputElement>(null)
  const [menuPoint, setMenuPoint] = useState<BrowserPlusHostPoint | undefined>(undefined)
  const [menuAlignEnd, setMenuAlign] = useState(false)
  // T54: box-level focusin/focusout mirrors CSS focus-within (an input-level
  // blur would unmount Go mid-click on Win/Linux — the button takes focus on
  // mousedown and the click would land on the star underneath).
  const [addressFocused, setAddressFocused] = useState(false)
  const goRef = useRef<HTMLButtonElement>(null)
  const [managerOpen, setManagerOpen] = useState(false)
  const [barFolderId, setBarFolderId] = useState<string | undefined>(undefined)
  const [barFolderRect, setBarFolderRect] = useState<DOMRect | undefined>(undefined)
  // plan-018 T62: the context-menu bookmarks entry opens the bar-style flyout
  // (clamped, short labels, per-row multi-line hover) instead of an official submenu.
  const [bookmarkFlyoutPoint, setBookmarkFlyoutPoint] = useState<{ x: number; y: number } | undefined>(undefined)
  // R10-2: right-clicking the star opens a save-to/move-to folder picker
  const [starPickerRect, setStarPickerRect] = useState<DOMRect | undefined>(undefined)
  const bookmarkDisplay = useSyncExternalStore(
    (onStoreChange) => bookmarkDisplayStore.subscribe(onStoreChange),
    () => bookmarkDisplayStore.getSnapshot(),
  ).display
  // T59: the translate affordances follow the plugin's enabled setting; a done
  // translation keeps its restore exit (the menu entry) when disabled mid-way.
  const translateEnabled = useSyncExternalStore(
    (onStoreChange) => translateEnabledStore.subscribe(onStoreChange),
    () => translateEnabledStore.getSnapshot(),
  ).enabled
  // T49 seam: the T20 recovery effect parks its neutralizer here so the submit
  // handler (a different closure) can release the caret and stop retries.
  const addressReleaseRef = useRef<{ input: HTMLInputElement; release: () => void } | undefined>(undefined)
  // Arrow wrappers (E-8 discipline) over the LIVE face — a captured snapshot
  // would stale across tabs (BL-1 class).
  const bookmarkTree = useSyncExternalStore(
    (onStoreChange) => bookmarks.subscribe(onStoreChange),
    () => bookmarks.getSnapshot(),
  )
  const bookmarkRows = flattenBookmarks(bookmarkTree)
  const currentUrl = target?.url
  const bookmarked = currentUrl !== undefined && containsUrl(bookmarkTree, currentUrl)
  const starPickerItems = (): readonly { id: string; label: string }[] => {
    const head = bookmarked
      ? [{ id: '__remove', label: t('bookmark.remove') }, { id: 'root', label: t('bookmark.moveToRoot') }]
      : [{ id: 'root', label: t('bookmark.saveToRoot') }]
    return [...head, ...flattenFolders(bookmarkTree).map(folder => ({ id: folder.id, label: `${t('bookmark.saveTo')} ${folder.label}` }))]
  }
  const viewport = state?.viewport
  const viewportIconOf = (mode: BrowserPlusViewportMode | undefined) => mode === 'mobile'
    ? <IconSmartphone />
    : mode === 'pad' ? <IconTablet />
    : <IconMonitor />
  const viewportModeLabel = (mode: BrowserPlusViewportMode | undefined) => t(`toolbar.viewport.${mode ?? 'free'}` as BrowserPlusKey)
  const cycleViewport = (): void => {
    const next = nextViewportMode(viewport?.mode ?? 'free')
    setViewportMode(tab.id, next)
  }

  useEffect(() => tab.actions.bindCommands({ refresh: () => { reload(tab.id) } }), [tab.actions, tab.id, reload])

  // T20/F2: a freshly created blank tab (no initial url) puts the caret in the
  // address bar with the draft selected. The sidebar's openWithPaneFocus runs
  // flushSync(open()) — this mount focus happens inside it — and then steals
  // focus to the pane container, so bounded async retries (setTimeout(0) is
  // guaranteed to run after that whole synchronous stack) win it back. Only an
  // async attempt may latch `landed`; a user pointerdown cancels recovery.
  useLayoutEffect(() => {
    if (initialUrl.current !== undefined) return
    const input = addressRef.current
    if (input === null) return
    let landed = false
    // T49: a user-initiated address submit releases the caret for good —
    // pending recovery attempts must not steal it back.
    let released = false
    addressReleaseRef.current = { input, release: (): void => { released = true } }
    input.focus()
    input.select()
    const attempt = (): void => {
      if (landed || released || !input.isConnected) return
      input.focus()
      if (document.activeElement === input) landed = true
    }
    const timers: number[] = []
    const frames: number[] = []
    timers.push(window.setTimeout(attempt, 0))
    frames.push(requestAnimationFrame(attempt))
    frames.push(requestAnimationFrame(() => { frames.push(requestAnimationFrame(attempt)) }))
    timers.push(window.setTimeout(attempt, 150))
    const userTakesOver = (): void => { landed = true }
    document.addEventListener('pointerdown', userTakesOver, { capture: true, once: true })
    return () => {
      for (const id of timers) window.clearTimeout(id)
      for (const id of frames) cancelAnimationFrame(id)
      document.removeEventListener('pointerdown', userTakesOver, { capture: true })
      addressReleaseRef.current = undefined
    }
  }, [])

  useLayoutEffect(() => {
    const hide = mount({
      tabId: tab.id, signal: tab.signal, viewportId, applicationOrigin: window.location.origin,
      initial: initial.current, initialUrl: initialUrl.current, isolated: initialIsolated.current,
      openTab: (url) => { tab.actions.openTab('browser', { params: { url }, revealIfOpened: false }) },
    })
    setMountEpoch(value => value + 1)
    return hide
  }, [mount, tab.id, tab.signal, tab.actions, viewportId, actions])

  // T21/F7: re-subscribe after every (re)mount — a new occurrence installs a new controller.
  // The anchor arrives in host client coordinates (E-7 H1) and clamps into the
  // visible viewport rect as containment.
  useEffect(() => onContextMenu(tab.id, (point) => {
    const container = document.getElementById(viewportId)
    const rect = container?.getBoundingClientRect()
    const anchored = container === null || rect === undefined ? point : clampPointIntoRect(point, rect)
    // Submenus grow rightward; an anchor in the pane's right half would push
    // them past the browser pane edge — open toward the pane center instead.
    setMenuAlign(rect !== undefined && anchored.x > rect.x + rect.width / 2)
    setBookmarkFlyoutPoint(undefined)
    // plan-020 must-fix 2: a fresh right-click retires any open folder
    // dropdown as well — including the flyout-origin cascade reusing the id.
    setBarFolderId(undefined)
    setBarFolderRect(undefined)
    setMenuPoint(anchored)
  }), [onContextMenu, tab.id, mountEpoch, viewportId])

  const unknown = frame.address === 'unknown'
  // L-8: persisted restore urls are untrusted durable data — re-validate at
  // this consumption point before anything reaches openExternalWindow.
  const externalUrl = unknown || target === undefined ? undefined
    : (() => { const parsed = parseBrowserAddress(target.url, window.location.origin); return parsed.ok ? parsed.target.url : undefined })()
  const translation = state?.translation
  const languageLabel = (id: string | undefined): string => {
    if (id === undefined) return ''
    return TARGET_LANGUAGE_IDS.includes(id) ? t(`language.${id}` as BrowserPlusKey) : id
  }
  const translateLabel = translation?.status === 'running' ? t('toolbar.translate.running')
    : translation?.status === 'done' ? t('toolbar.translate.done')
    : t('toolbar.translate.off', { language: languageLabel(translation?.target) })
  const failure = state?.addressFailure
  const error = frame.error
  const submit = (event: FormEvent): void => {
    event.preventDefault()
    // T49: release the caret/selection on submit; Chromium-style focus
    // handoff to the page (best-effort element focus — desktop keyboard
    // routing targets the webview dataset regardless of DOM focus).
    const held = addressReleaseRef.current
    if (held !== undefined && document.activeElement === held.input) {
      held.release()
      held.input.blur()
      ;(document.getElementById(viewportId)?.firstElementChild as HTMLElement | null)?.focus?.()
    }
    loadUrl(tab.id, draft)
  }
  const menuEntries = buildBrowserPlusMenuEntries(t, {
    canGoBack: frame.canGoBack, canGoForward: frame.canGoForward,
    hasTarget: target !== undefined, canOpenExternal: externalUrl !== undefined,
    ...(translation === undefined || (!translateEnabled && translation.status !== 'done') ? {} : { translate: { status: translation.status, targetLabel: languageLabel(translation.target) } }),
    canClearSiteData: true,
    shortcuts: {
      back: navShortcut?.('browserPlus.nav.back'),
      forward: navShortcut?.('browserPlus.nav.forward'),
      reload: tab.refreshShortcut === undefined ? undefined : { keys: tab.refreshShortcut.keys },
      translate: navShortcut?.('browserPlus.translate.toggle'),
    },
  })
  const selectMenuEntry = (id: string): void => {
    setMenuPoint(undefined)
    if (id === 'back') goBack(tab.id)
    else if (id === 'forward') goForward(tab.id)
    else if (id === 'reload') reload(tab.id)
    else if (id === 'translate') toggleTranslate(tab.id)
    else if (id === 'restoreOriginal') restoreOriginal(tab.id)
    else if (id === 'openExternal' && externalUrl !== undefined) openExternalWindow(externalUrl)
    else if (id === 'clearSiteData') clearSiteData(tab.id)
    else if (id === 'newIsolatedTab') tab.actions.openTab('browser', { params: { isolated: true }, revealIfOpened: false })
    else if (id === 'bookmarkManager') setManagerOpen(true)
    else if (id === 'bookmarks' && menuPoint !== undefined) setBookmarkFlyoutPoint({ x: menuPoint.x, y: menuPoint.y })
  }

  return (
    <div className={css.root}>
      <form className={css.toolbar} onSubmit={submit}>
        <Tooltip label={t('back')} shortcutKeys={navShortcut?.('browserPlus.nav.back')?.keys} side="bottom" delayMs={500}>
          <span className={css.toolWrap}>
            <button type="button" className={css.tool} aria-label={t('back')} disabled={!frame.canGoBack} onClick={() => { goBack(tab.id) }}><IconChevronLeftOutlineRegular /></button>
          </span>
        </Tooltip>
        <Tooltip label={t('forward')} shortcutKeys={navShortcut?.('browserPlus.nav.forward')?.keys} side="bottom" delayMs={500}>
          <span className={css.toolWrap}>
            <button type="button" className={css.tool} aria-label={t('forward')} disabled={!frame.canGoForward} onClick={() => { goForward(tab.id) }}><IconChevronRightOutlineRegular /></button>
          </span>
        </Tooltip>
        <Tooltip label={t('reload')} shortcutKeys={tab.refreshShortcut?.keys} side="bottom" delayMs={500}>
          <span className={css.toolWrap}>
            <button type="button" className={css.tool} aria-label={t('reload')} aria-keyshortcuts={tab.refreshShortcut?.aria} disabled={target === undefined || mountEpoch === 0} onClick={() => { reload(tab.id) }}><IconRefreshOutlineRegular /></button>
          </span>
        </Tooltip>
        <div className={css.addressBox}
          onFocus={(event) => { if (event.target === addressRef.current) setAddressFocused(true) }}
          onBlur={(event) => {
            // Keep the Go slot only while focus moves INTO Go; focusing the
            // star (or leaving the box) returns the star slot — otherwise the
            // star's own click would swap the slot to Go mid-press and the
            // click would land on Go (submit) instead of bookmarking.
            if (event.relatedTarget !== goRef.current) setAddressFocused(false)
          }}>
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
          {addressFocused
            ? <button ref={goRef} type="submit" data-slot="go" className={[css.tool, css.addressGo].join(' ')} aria-label={t('go')} title={t('go')}><IconLinkOutlineRegular /></button>
            : <button type="button" data-slot="star" className={css.addressStar} aria-label={t(bookmarked ? 'bookmark.remove' : 'bookmark.add')}
                data-bookmarked={bookmarked ? 'true' : undefined}
                disabled={currentUrl === undefined}
                onClick={() => {
                  if (currentUrl === undefined) return
                  if (bookmarked) {
                    const hit = bookmarkRows.find(row => row.url === currentUrl)
                    if (hit !== undefined) bookmarks.removeNode(hit.id)
                  } else bookmarks.addBookmark('root', currentUrl, target?.title ?? currentUrl)
                }}
                onContextMenu={(event) => {
                  event.preventDefault()
                  setStarPickerRect(event.currentTarget.getBoundingClientRect())
                }}>
                {bookmarked ? <IconStarFilled /> : <IconStarOutline />}
              </button>}
        </div>
        <Tooltip label={t('toolbar.viewport.hint', { current: viewportModeLabel(viewport?.mode), next: viewportModeLabel(nextViewportMode(viewport?.mode ?? 'free')) })}
          shortcutKeys={navShortcut?.('browserPlus.viewport.mode')?.keys} side="bottom" delayMs={500}>
          <span className={css.toolWrap}>
            <button type="button" className={css.tool}
              aria-label={t('toolbar.viewport.hint', { current: viewportModeLabel(viewport?.mode), next: viewportModeLabel(nextViewportMode(viewport?.mode ?? 'free')) })}
              data-pressed={viewport !== undefined && viewport.mode !== 'free' ? 'true' : undefined}
              onClick={cycleViewport}>
              {viewportIconOf(viewport?.mode)}
            </button>
          </span>
        </Tooltip>
        {translateEnabled && <Tooltip label={translateLabel}
          shortcutKeys={translation?.status === 'running' ? undefined : navShortcut?.('browserPlus.translate.toggle')?.keys}
          side="bottom" delayMs={500}>
          <span className={css.toolWrap}>
            <button type="button" className={[css.tool, translation?.status === 'running' ? css.toolBusy : ''].join(' ')} aria-label={translateLabel}
              aria-busy={translation?.status === 'running' ? true : undefined}
              data-pressed={translation?.status === 'done' ? 'true' : undefined}
              disabled={translation === undefined || translation.status === 'running' || (translation.status === 'off' && target === undefined)}
              onClick={() => {
                if (translation?.status === 'done') restoreOriginal(tab.id)
                else toggleTranslate(tab.id)
              }}>
              <IconGlobeOutlineRegular />
              {translation?.status === 'done'
                && <span className={css.toolBadge}>{t(translation.mode === 'bilingual' ? 'toolbar.translate.badge.bilingual' : 'toolbar.translate.badge.fulltext')}</span>}
            </button>
          </span>
        </Tooltip>}
        <Tooltip label={t('external')} side="bottom" delayMs={500}>
          <span className={css.toolWrap}>
            <button type="button" className={css.tool} aria-label={t('external')} disabled={externalUrl === undefined}
              onClick={externalUrl === undefined ? undefined : () => { openExternalWindow(externalUrl) }}
            ><IconRightUpOutlineRegular size={14} /></button>
          </span>
        </Tooltip>
      </form>
      {bookmarkDisplay === 'bar' ? <div className={css.bookmarkBar} role="toolbar" aria-label={t('menu.bookmarks')}>
        {(bookmarkTree.root.children ?? []).map(child => child.kind === 'bookmark' && child.url !== undefined
          ? <Tooltip key={child.id} label={bookmarkHoverLabel(child)} side="bottom" delayMs={150} maxWidth={320}>
              <button type="button" className={css.bookmarkBarItem}
                onClick={() => { loadUrl(tab.id, child.url ?? '') }}>{bookmarkShortLabel(child)}</button>
            </Tooltip>
          : <button key={child.id} type="button" className={css.bookmarkBarItem}
              aria-expanded={barFolderId === child.id}
              onClick={(event) => {
                setBarFolderId(barFolderId === child.id ? undefined : child.id)
                setBarFolderRect(event.currentTarget.getBoundingClientRect())
              }}><IconFolderCloseRegular size={14} /> {child.title.length > 10 ? `${child.title.slice(0, 10)}…` : child.title}</button>)}
      </div> : null}
      {(barFolderId !== undefined && barFolderRect !== undefined) || bookmarkFlyoutPoint !== undefined ? (() => {
        // plan-020 T64: one row renderer + one clamp serve every flyout
        // surface; the hover's FIRST line is the folder path when the
        // bookmark lives inside folder(s) — both entries present the same
        // directory-to-bookmark structure the bookmark bar does.
        const renderRows = (items: readonly { id: string; label: string; shortLabel?: string; disabled?: boolean }[], close: () => void) =>
          items.map(item => {
            const row = bookmarkRows.find(entry => entry.id === item.id)
            const node = row === undefined ? undefined : findNodeById(bookmarkTree, item.id)
            const button = <button key={item.id} type="button" role="menuitem" aria-label={item.id} className={css.barDropItem}
              disabled={item.disabled === true}
              onClick={() => {
                close()
                if (row !== undefined) loadUrl(tab.id, row.url)
              }}>{item.shortLabel ?? item.label}</button>
            return node === undefined ? button : <Tooltip key={item.id} label={bookmarkHoverLabel(node, bookmarkPathOf(bookmarkTree, item.id))} side="right" delayMs={150} maxWidth={320}>{button}</Tooltip>
          })
        const viewport = { width: window.innerWidth, height: window.innerHeight }
        const cascade = barFolderId !== undefined && barFolderRect !== undefined && bookmarkFlyoutPoint !== undefined
        const flyout = bookmarkFlyoutPoint === undefined ? null : (() => {
          // The context-menu flyout mirrors the BAR's root rows: bookmarks as
          // short-label rows, folders as navigable rows.
          const children = bookmarkTree.root.children ?? []
          const rows = children.length === 0
            ? <button type="button" role="menuitem" aria-label="__none" className={css.barDropItem} disabled>{t('bookmark.manager.empty')}</button>
            : children.map(child => child.kind === 'bookmark' && child.url !== undefined
              ? (() => {
                const url = child.url
                const button = <button key={child.id} type="button" role="menuitem" aria-label={child.id} className={css.barDropItem}
                  onClick={() => { setBookmarkFlyoutPoint(undefined); if (url !== undefined) loadUrl(tab.id, url) }}>{bookmarkShortLabel(child)}</button>
                return <Tooltip key={child.id} label={bookmarkHoverLabel(child)} side="right" delayMs={150} maxWidth={320}>{button}</Tooltip>
              })()
              : <button key={child.id} type="button" role="menuitem" aria-label={child.id} className={css.barDropItem}
                  aria-haspopup="menu" aria-expanded={barFolderId === child.id}
                  onClick={(event) => {
                    setBarFolderId(barFolderId === child.id ? undefined : child.id)
                    setBarFolderRect(event.currentTarget.getBoundingClientRect())
                  }}><IconFolderCloseRegular size={14} /> {child.title.length > 10 ? `${child.title.slice(0, 10)}…` : child.title}</button>)
          return <BarDropPanel spec={{ kind: 'below', x: bookmarkFlyoutPoint.x, y: bookmarkFlyoutPoint.y }} rowCount={Math.max(children.length, 1)}>{rows}</BarDropPanel>
        })()
        // Rendered AFTER the flyout: at the same z-index the cascade stacks above.
        const dropdown = barFolderId === undefined || barFolderRect === undefined ? null : (() => {
          const items = barFolderItems(bookmarkTree.root.children?.find(c => c.id === barFolderId), t('bookmark.manager.empty'))
          const close = cascade
            ? () => { setBarFolderId(undefined); setBookmarkFlyoutPoint(undefined) }
            : () => setBarFolderId(undefined)
          // Bar-origin drops below the bar button; a cascade opens BESIDE its
          // folder row (the panel flips LEFT by its measured width).
          return <BarDropPanel spec={cascade
            ? { kind: 'beside', rowLeft: barFolderRect.left, rowRight: barFolderRect.right, rowTop: barFolderRect.top }
            : { kind: 'below', x: barFolderRect.x, y: barFolderRect.bottom }} rowCount={items.length}>{renderRows(items, close)}</BarDropPanel>
        })()
        return <>{flyout}{dropdown}</>
      })() : null}
      {starPickerRect !== undefined ? (
        <Menu open portal autoFocus
          anchor={<span aria-hidden />}
          items={starPickerItems()}
          anchorPoint={{ x: starPickerRect.x, y: starPickerRect.bottom }}
          onClose={() => { setStarPickerRect(undefined) }}
          onSelect={(id) => {
            setStarPickerRect(undefined)
            if (currentUrl === undefined) return
            if (id === '__remove') {
              const hit = bookmarkRows.find(row => row.url === currentUrl)
              if (hit !== undefined) bookmarks.removeNode(hit.id)
              return
            }
            if (bookmarked) {
              const hit = bookmarkRows.find(row => row.url === currentUrl)
              if (hit !== undefined) bookmarks.moveNode(hit.id, id)
            } else bookmarks.addBookmark(id, currentUrl, target?.title ?? currentUrl)
          }}
        />
      ) : null}
      <Menu
        open={menuPoint !== undefined}
        portal
        autoFocus
        contextual
        align={menuAlignEnd ? 'end' : 'start'}
        anchor={<span aria-hidden />}
        items={menuEntries}
        anchorPoint={menuPoint === undefined ? undefined : { x: menuPoint.x, y: menuPoint.y }}
        onClose={() => { setMenuPoint(undefined) }}
        onSelect={selectMenuEntry}
      />
      {error !== undefined && <div className={css.failure} role="status">{error.code !== undefined && error.description !== undefined
        ? t('load.failed.detail', { code: String(error.code), description: error.description })
        : t('load.failed')}</div>}
      {failure !== undefined && <div className={css.failure} role="alert">{t(`error.${failure}`)}</div>}
      <div className={css.content} aria-busy={frame.loading}>
        <BookmarkManager open={managerOpen} onClose={() => { setManagerOpen(false) }} bookmarks={bookmarks} t={t} />
        <div id={viewportId}
          className={[css.viewport, viewport !== undefined && viewport.mode !== 'free' ? css.viewportDevice : ''].join(' ')}
          aria-label={t('type.label')}
          data-mode={viewport?.mode}
          style={viewport === undefined || viewport.mode === 'free' ? undefined : {
            // Fixed device size clamped by the pane (width min(w, available)
            // expressed as width + maxWidth — identical semantics, serializable)
            width: viewport.width,
            maxWidth: '100%',
            height: viewport.height,
            maxHeight: '100%',
            margin: 'auto',
          }} />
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
      {(menuPoint !== undefined || barFolderId !== undefined || starPickerRect !== undefined || bookmarkFlyoutPoint !== undefined) && (
        // Guest webview pointer events never reach the host DOM, so a Menu's
        // own outside-pointerdown close can never fire for page clicks; this
        // fixed z-auto scrim (rendered after .bp-content, under the z-1100
        // portaled menu) is the page-area close surface (hotfix F1).
        <div
          data-bp-menu-scrim=""
          style={{ position: 'fixed', inset: 0 }}
          onPointerDown={(event) => { event.preventDefault(); event.stopPropagation(); setMenuPoint(undefined); setBarFolderId(undefined); setStarPickerRect(undefined); setBookmarkFlyoutPoint(undefined) }}
          onWheel={() => { setMenuPoint(undefined); setBarFolderId(undefined); setStarPickerRect(undefined); setBookmarkFlyoutPoint(undefined) }}
        />
      )}
    </div>
  )
}
