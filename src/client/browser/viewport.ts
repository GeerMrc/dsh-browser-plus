/** Viewport size modes (P4, plan-011 T40): per-tab layout constraint + UA. */

/** The three size modes; free fills the pane with the app-default UA. */
export type BrowserPlusViewportMode = 'free' | 'mobile' | 'pad'

/** The one cycle order every trigger shares (button click and ⌘⌥M). */
export function nextViewportMode(mode: BrowserPlusViewportMode): BrowserPlusViewportMode {
  return mode === 'free' ? 'mobile' : mode === 'mobile' ? 'pad' : 'free'
}

/** Mode UA overrides (Safari forms — the responsive layouts sites key on). */
export const BROWSER_PLUS_VIEWPORT_UAS: Record<BrowserPlusViewportMode, string | undefined> = {
  free: undefined,
  mobile: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  pad: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
}

let defaultViewportUserAgent: string | undefined

/**
 * Capture the app-default UA ONCE from the first override-free guest. The
 * capture must not happen on a guest created under a persisted non-free mode
 * (its createElement preset would feed the MODE UA back as "default"), and
 * getUserAgent needs a loaded guest — so the carrier calls this from the
 * first guest it creates WITHOUT the useragent attribute.
 * @param userAgent - the override-free guest's UA.
 * @returns the captured default (subsequent calls return the first capture).
 */
export function captureDefaultViewportUserAgent(userAgent: string): string {
  defaultViewportUserAgent ??= userAgent
  return defaultViewportUserAgent
}

/** Read the captured default; the host renderer's own UA as a bootstrap fallback. */
export function defaultViewportUserAgentOr(navigatorUserAgent: string): string {
  return defaultViewportUserAgent ?? navigatorUserAgent
}

/** T40a defaults (docs/evidence/T40a-device-sizes.md): iPhone 12-15 and iPad Pro/Air 11". */
export const DEFAULT_VIEWPORT_SIZES = {
  mobile: { width: 390, height: 844 },
  pad: { width: 820, height: 1180 },
} as const

/** A served config form face (the settings snapshot seam). */
interface FormLike {
  getSnapshot(): { value: { viewport?: { mobileWidth: number; mobileHeight: number; padWidth: number; padHeight: number } } | undefined }
  subscribe(listener: () => void): () => void
}

/**
 * Watch the served form's viewport node and fire `refresh` when the sizes
 * actually change (T42 instant effect): an absent node keeps the last sizes,
 * translate-only edits never fire, and the disposer unsubscribes.
 * @param form - the served dsh-browser-plus config form.
 * @param refresh - called once per real size change.
 * @returns the unsubscribe handle.
 */
export function createViewportSizesWatcher(form: FormLike, refresh: () => void): () => void {
  const read = (): string => {
    const viewport = form.getSnapshot().value?.viewport
    return viewport === undefined ? '' : `${String(viewport.mobileWidth)}/${String(viewport.mobileHeight)}/${String(viewport.padWidth)}/${String(viewport.padHeight)}`
  }
  let last = read()
  return form.subscribe(() => {
    const next = read()
    if (next === '' || next === last) return
    last = next
    refresh()
  })
}

/**
 * Strip the Electron token from a raw UA (T51): Google sign-in blocks
 * embedded-browser UA strings carrying `Electron/x.y.z`; a sanitized plain
 * Chrome token is the community-verified compatibility path. Unconditional —
 * no setting toggles it.
 */
export function sanitizeElectronUserAgent(userAgent: string): string {
  return userAgent.replace(/\s*Electron\/[0-9.]+/gu, '')
}
