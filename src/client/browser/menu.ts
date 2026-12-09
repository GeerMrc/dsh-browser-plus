/** Context-menu construction shared by the chrome face and future dynamic entries (T35 seam). */
import type { MenuEntry } from '@deepseek-ai/dsh-client-ui-primitives'
import { browserPlusMetrics } from '../view/styles.ts'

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

/** Flyout panel geometry: .bp-barDrop renders at an exact 260px (border-box)
 * with 34px rows (barDropItem padding 7×2 + the 13px/20px line) plus 8px of
 * panel padding; the numbers match the laid-out panel so edge clamps and the
 * cascade left-flip land flush without measuring (deterministic in jsdom). */
/** Clamp with an explicit panel size (the measured-placement path); the
 * estimate constants live with {@link clampFlyoutRect}, this variant implies
 * none. */
export function clampFlyoutRectSized(x: number, y: number, width: number, height: number, viewport: { width: number; height: number }): { left: number; top: number } {
  const margin = 8
  return {
    left: Math.min(Math.max(x, margin), Math.max(margin, viewport.width - margin - width)),
    top: Math.min(Math.max(y, margin), Math.max(margin, viewport.height - margin - height)),
  }
}

export function clampFlyoutRect(x: number, y: number, rowCount: number, viewport: { width: number; height: number }): { left: number; top: number } {
  // Estimate consumes the shared metrics (R22-4): the width ceiling and the
  // row-height derivation live with the cssText they must match.
  return clampFlyoutRectSized(x, y, browserPlusMetrics.barDropMaxWidth, rowCount * browserPlusMetrics.barDropRowHeight + browserPlusMetrics.barDropPanelPad, viewport)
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
  // plan-018 T62: a plain entry — the official submenu neither flips at pane
  // edges nor carries per-row hover tooltips, so the body opens the same
  // clamped custom flyout the bookmark bar uses instead.
  const bookmarksEntry = [{ id: 'bookmarks', label: t('menu.bookmarks'), disabled: false }]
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
