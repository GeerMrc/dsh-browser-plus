/** Context-menu construction shared by the chrome face and future dynamic entries (T35 seam). */
import type { MenuEntry } from '@deepseek-ai/dsh-client-ui-primitives'

/** A right-click position in guest-page coordinates (Electron `context-menu` params). */
export interface BrowserPlusGuestPoint {
  readonly x: number
  readonly y: number
}

/** A right-click position translated into host-page coordinates for menu anchoring. */
export interface BrowserPlusHostPoint {
  readonly x: number
  readonly y: number
}

/** The part of the host element box the guest origin offset needs. */
export interface BrowserPlusBoxOrigin {
  readonly left: number
  readonly top: number
}

/**
 * Translate a webview context-menu point into host coordinates by the host
 * element's viewport origin. Assumes guest zoom factor 1 (manual-protocol
 * check item; a deviation only shifts the menu, never breaks it).
 * @param point - guest coordinates from the Electron `context-menu` params.
 * @param origin - host element rect origin.
 * @returns host-page coordinates for menu anchoring.
 */
export function guestToHost(point: BrowserPlusGuestPoint, origin: BrowserPlusBoxOrigin): BrowserPlusHostPoint {
  return { x: origin.left + point.x, y: origin.top + point.y }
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
}

/**
 * Build the first-version context-menu entries as Menu data rows; the owner
 * maps entry ids to the same commands the toolbar buttons run.
 * @param t - locale translate face (runtime params reserved for T35 entries).
 * @param state - navigation facts for the enabled state.
 * @returns entries for the ui-primitives Menu.
 */
export function buildBrowserPlusMenuEntries(t: BrowserPlusMenuTranslate, state: BrowserPlusMenuState): MenuEntry[] {
  return [
    { id: 'back', label: t('back'), disabled: !state.canGoBack },
    { id: 'forward', label: t('forward'), disabled: !state.canGoForward },
    { id: 'reload', label: t('reload'), disabled: !state.hasTarget },
    { id: 'openExternal', label: t('external'), disabled: !state.canOpenExternal },
  ]
}
