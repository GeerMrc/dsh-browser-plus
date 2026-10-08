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

/** Locale keys the first-version menu entries consume; T35 two-state entries extend this union. */
export type BrowserPlusMenuKey = 'back' | 'forward' | 'reload' | 'external'

/** Translate face for menu labels; the params argument is the T35 runtime-dynamic seam. */
export type BrowserPlusMenuTranslate = (key: BrowserPlusMenuKey, params?: Record<string, string>) => string

/** Navigation facts the menu entries derive their enabled state from (toolbar-parity conditions). */
export interface BrowserPlusMenuState {
  readonly canGoBack: boolean
  readonly canGoForward: boolean
  /** A committed or requested target exists. */
  readonly hasTarget: boolean
  /** External opening is available (an unknown address forbids it). */
  readonly canOpenExternal: boolean
  /** Effective key labels per entry id, when the shortcuts catalog serves them. */
  readonly shortcuts?: Readonly<Record<'back' | 'forward' | 'reload', { readonly keys: readonly string[]; readonly aria?: string } | undefined>>
}

/**
 * Build the first-version context-menu entries as Menu data rows; the owner
 * maps entry ids to the same commands the toolbar buttons run.
 * @param t - locale translate face (runtime params reserved for T35 entries).
 * @param state - navigation facts and effective shortcuts for the enabled state.
 * @returns entries for the ui-primitives Menu.
 */
export function buildBrowserPlusMenuEntries(t: BrowserPlusMenuTranslate, state: BrowserPlusMenuState): MenuEntry[] {
  const shortcut = (id: 'back' | 'forward' | 'reload') => {
    const entry = state.shortcuts?.[id]
    return entry === undefined ? undefined : { keys: entry.keys, ...(entry.aria === undefined ? {} : { aria: entry.aria }) }
  }
  return [
    { id: 'back', label: t('back'), disabled: !state.canGoBack, ...(shortcut('back') === undefined ? {} : { shortcut: shortcut('back') }) },
    { id: 'forward', label: t('forward'), disabled: !state.canGoForward, ...(shortcut('forward') === undefined ? {} : { shortcut: shortcut('forward') }) },
    { id: 'reload', label: t('reload'), disabled: !state.hasTarget, ...(shortcut('reload') === undefined ? {} : { shortcut: shortcut('reload') }) },
    { id: 'openExternal', label: t('external'), disabled: !state.canOpenExternal },
  ]
}
