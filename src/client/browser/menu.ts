/** Context-menu construction shared by the chrome face and future dynamic entries (T35 seam). */
import type { MenuEntry } from '@deepseek-ai/dsh-client-ui-primitives'

/** A right-click position in host-window client coordinates, as delivered by the Electron webview context-menu params (E-7 H1). */
export interface BrowserPlusHostPoint {
  readonly x: number
  readonly y: number
}

/** The containment rect the anchor clamps into (DOMRect subset). */
export interface HostRect {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
}

/**
 * Clamp an anchor point into a rect inset by a margin. Under the established
 * coordinate semantics the point is already correct and this is a no-op; it
 * exists as containment so any future coordinate-space change can at worst
 * pin the menu to the visible page area, never off-pane (viewport-level
 * clamping stays with the Menu primitive).
 * @param point - anchor candidate in host client coordinates.
 * @param rect - visible viewport rect (the webview fills it).
 * @param margin - inset from the rect edges (default 8).
 * @returns the clamped anchor.
 */
export function clampPointIntoRect(point: BrowserPlusHostPoint, rect: HostRect, margin = 8): BrowserPlusHostPoint {
  return {
    x: Math.min(Math.max(point.x, rect.left + margin), rect.right - margin),
    y: Math.min(Math.max(point.y, rect.top + margin), rect.bottom - margin),
  }
}

/** Locale keys the menu entries consume (T35 adds the translate two-state pair). */
export type BrowserPlusMenuKey = 'back' | 'forward' | 'reload' | 'external' | 'translate' | 'restoreOriginal' | 'menu.bookmarks' | 'menu.clearSiteData' | 'menu.newIsolatedTab' | 'menu.bookmarkManager'

/** Translate face for menu labels; the params argument carries the target language. */
export type BrowserPlusMenuTranslate = (key: BrowserPlusMenuKey, params?: Record<string, string>) => string

/** Navigation facts the menu entries derive their enabled state from (toolbar-parity conditions). */
export interface BrowserPlusMenuState {
  readonly canGoBack: boolean
  readonly canGoForward: boolean
  /** A committed or requested target exists. */
  readonly hasTarget: boolean
  /** External opening is available (an unknown address forbids it). */
  readonly canOpenExternal: boolean
  /** Translation facts (T35): absent on surfaces without translation state. */
  readonly translate?: {
    readonly status: 'off' | 'running' | 'done'
    /** Display name of the resolved target language for the dynamic label. */
    readonly targetLabel: string
  }
  /** Effective key labels per entry id, when the shortcuts catalog serves them. */
  readonly shortcuts?: Readonly<Record<'back' | 'forward' | 'reload' | 'translate', { readonly keys: readonly string[]; readonly aria?: string } | undefined>>
  /** Flattened bookmark rows (plan-016 T56): id-addressed, path-prefixed labels. */
  readonly bookmarks?: readonly { readonly id: string; readonly label: string; readonly url: string }[]
  /** Site-data clearing is wired (plan-015 T52): absent surfaces hide it. */
  readonly canClearSiteData?: boolean
}

/**
 * Build the context-menu entries as Menu data rows; the owner maps entry ids
 * to the same commands the toolbar buttons run. The translate pair is
 * two-state: the "translate to <language>" entry while untranslated (disabled
 * mid-run or without a page), the restore-original entry once done.
 * @param t - locale translate face (params reserved for T35 entries).
 * @param state - navigation facts, translation state, and effective shortcuts.
 * @returns entries for the ui-primitives Menu.
 */
export function buildBrowserPlusMenuEntries(t: BrowserPlusMenuTranslate, state: BrowserPlusMenuState): MenuEntry[] {
  const shortcut = (id: 'back' | 'forward' | 'reload' | 'translate') => {
    const entry = state.shortcuts?.[id]
    return entry === undefined ? undefined : { keys: entry.keys, ...(entry.aria === undefined ? {} : { aria: entry.aria }) }
  }
  const translateEntry = (() => {
    const translate = state.translate
    if (translate === undefined) return []
    if (translate.status === 'done') {
      return [{ id: 'restoreOriginal', label: t('restoreOriginal'), disabled: false }]
    }
    return [{
      id: 'translate',
      label: t('translate', { language: translate.targetLabel }),
      disabled: translate.status === 'running' || !state.hasTarget,
      ...(shortcut('translate') === undefined ? {} : { shortcut: shortcut('translate') }),
    }]
  })()
  const bookmarksEntry = state.bookmarks === undefined ? [] : [{
    id: 'bookmarks',
    label: t('menu.bookmarks'),
    // submenu is MenuItem[] in the primitives contract — separators are
    // top-level only; the danger styling separates clear from the list.
    // One rendered level (primitive limit): flattened, path-prefixed rows;
    // destructive management lives in the bookmark manager (T57).
    submenu: state.bookmarks.map(bookmark => ({ id: bookmark.id, label: bookmark.label })),
  }]
  return [
    ...bookmarksEntry,
    { id: 'back', label: t('back'), disabled: !state.canGoBack, ...(shortcut('back') === undefined ? {} : { shortcut: shortcut('back') }) },
    { id: 'forward', label: t('forward'), disabled: !state.canGoForward, ...(shortcut('forward') === undefined ? {} : { shortcut: shortcut('forward') }) },
    { id: 'reload', label: t('reload'), disabled: !state.hasTarget, ...(shortcut('reload') === undefined ? {} : { shortcut: shortcut('reload') }) },
    ...translateEntry,
    { id: 'openExternal', label: t('external'), disabled: !state.canOpenExternal },
    ...(state.canClearSiteData === true ? [{ id: 'clearSiteData', label: t('menu.clearSiteData'), disabled: !state.hasTarget }] : []),
    { id: 'newIsolatedTab', label: t('menu.newIsolatedTab'), disabled: false },
    { id: 'bookmarkManager', label: t('menu.bookmarkManager'), disabled: false },
  ]
}
