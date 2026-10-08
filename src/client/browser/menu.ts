/** Context-menu construction shared by the chrome face and future dynamic entries (T35 seam). */
import type { MenuEntry } from '@deepseek-ai/dsh-client-ui-primitives'

/** A right-click position in screen (device-independent) coordinates as delivered by the Electron `context-menu` params. */
export interface BrowserPlusScreenPoint {
  readonly x: number
  readonly y: number
}

/** A right-click position translated into host-page client coordinates for menu anchoring. */
export interface BrowserPlusHostPoint {
  readonly x: number
  readonly y: number
}

/**
 * Translate an Electron context-menu screen position into host-page client
 * coordinates. The official docs do not label the params' coordinate system;
 * screen semantics rest on the alpha.8 symptom math (a page/guest
 * interpretation overflows the viewport and clamps the menu to the right
 * edge — the only self-consistent reading) with the alpha.9 user retest as
 * the pending second evidence, alongside the explicitly screen-coordinate
 * `system-context-menu` family and ecosystem practice.
 * @param point - screen position from the Electron `context-menu` params.
 * @param view - window providing the screen origin and chrome sizes.
 * @returns host-page client coordinates for menu anchoring.
 */
export function screenToClient(point: BrowserPlusScreenPoint, view: ScreenOrigin): BrowserPlusHostPoint {
  const chromeX = Math.max(0, view.outerWidth - view.innerWidth) / 2
  const chromeY = Math.max(0, view.outerHeight - view.innerHeight)
  return { x: point.x - view.screenX - chromeX, y: point.y - view.screenY - chromeY }
}

/** The window facts the screen-to-client translation needs. */
export interface ScreenOrigin {
  readonly screenX: number
  readonly screenY: number
  readonly outerWidth: number
  readonly outerHeight: number
  readonly innerWidth: number
  readonly innerHeight: number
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
