/** Browser-local tab records, independent from live frame state. */
import type { BrowserPlusAddressFailure, BrowserPlusTarget } from './url.ts'

/** One retained address. */
export type BrowserPlusHistoryEntry = BrowserPlusTarget

/** Observability recorded for a controlled navigation. */
export type BrowserPlusNavigationStatus =
  | { readonly status: 'empty' }
  | { readonly status: 'loading'; readonly revision: number }
  | { readonly status: 'known'; readonly revision: number }
  | { readonly status: 'unknown'; readonly revision: number }

/** Address refusal carried by browser-local records. */
export type BrowserPlusFailure = { readonly kind: 'address'; readonly reason: BrowserPlusAddressFailure }

/** Serializable record; the Electron carrier retains the address it can restore. */
export interface BrowserPlusTabState {
  readonly entries: readonly BrowserPlusHistoryEntry[]
  readonly index: number
  readonly request: { readonly revision: number; readonly target: BrowserPlusTarget } | undefined
  readonly navigation: BrowserPlusNavigationStatus
  readonly failure: BrowserPlusFailure | undefined
  /** Per-tab translation preference (T33); absent in pre-P3 snapshots. */
  readonly translate?: BrowserPlusTranslateTabFlag
  /** Per-tab viewport mode (P4); absent in pre-P4 snapshots. */
  readonly viewport?: BrowserPlusViewportTabFlag
  /** Agent-profile flag (plan-015 T53); absent in older snapshots. */
  readonly isolated?: boolean
}

/** Per-tab viewport mode flag (P4). */
export interface BrowserPlusViewportTabFlag {
  readonly mode: 'free' | 'mobile' | 'pad'
}

/** Per-tab translation preference: once enabled, navigations re-translate. */
export interface BrowserPlusTranslateTabFlag {
  readonly enabled: boolean
  readonly mode: 'fulltext' | 'bilingual'
}

/**
 * Read the selected address from a saved navigation record.
 * @param state - saved navigation.
 * @returns its last selected address, if any.
 */
export function currentBrowserPlusTarget(state: BrowserPlusTabState | undefined): BrowserPlusTarget | undefined {
  return state === undefined || state.index < 0 ? undefined : state.entries[state.index]
}

/**
 * Checkpoint an observed address without serializing native history (Electron
 * keeps Chromium-native history; persistence is single-entry by design, L-5).
 * @param target - current address.
 * @param revision - navigation generation.
 * @returns an address-only checkpoint.
 */
export function browserPlusAddressCheckpoint(target: BrowserPlusTarget, revision: number): BrowserPlusTabState {
  return { entries: [target], index: 0, request: { target, revision },
    navigation: { status: 'known', revision }, failure: undefined }
}
