/** Carrier-neutral page navigation and observable state. */
import type { HostObservable } from '@deepseek-ai/dsh-client-ui-slots'
import type { BrowserPlusTarget } from './url.ts'

/** A loading failure, optionally carrying the underlying browser's diagnostic. */
export interface BrowserPlusLoadError {
  readonly code: number | undefined
  readonly description: string | undefined
}

/** State consumed by browser chrome, without DOM or carrier identifiers. */
export interface BrowserPlusFrameState {
  readonly target: BrowserPlusTarget | undefined
  readonly address: 'empty' | 'requested' | 'observed' | 'unknown'
  readonly loading: boolean
  readonly canGoBack: boolean
  readonly canGoForward: boolean
  readonly error: BrowserPlusLoadError | undefined
  /** Undefined when this provider does not expose a sandbox control. */
  readonly sandboxEnabled: boolean | undefined
}

/** Viewport size-mode control (P4): constraint + UA, applied by the carrier. */
export interface BrowserPlusViewportControl {
  /**
   * Switch the mode. The UA applies immediately (element-level, effective for
   * subsequent loads); the carrier reloads the current document only when no
   * navigation is in flight (the pending document already carries the new UA).
   * @param mode - target mode; free restores the lazily captured app default.
   * @param size - constraint size for non-free modes (CSS px).
   */
  setMode(mode: 'free' | 'mobile' | 'pad', size: { width: number; height: number }): void
}

/** Optional embedding-sandbox control, not an Electron process-sandbox switch. */
export interface BrowserPlusSandboxControl {
  /** @param enabled - whether the provider's embedding sandbox is enforced. */
  setEnabled(enabled: boolean): void
}

/** In-page execution surface for guest-side features (translation injection). */
export interface BrowserPlusPageChannel {
  /** @param code - a JavaScript expression/statement evaluated in the guest. */
  runInPage(code: string): Promise<unknown>
  /** @param css - a stylesheet injected into the guest document. */
  insertCss(css: string): Promise<string>
}

/** Navigation owns page lifetime; mounting and hiding belong to the presentation. */
export interface BrowserPlusFrame extends HostObservable<BrowserPlusFrameState> {
  readonly sandbox?: BrowserPlusSandboxControl
  /** Present when the carrier supports viewport size modes (P4). */
  readonly viewport?: BrowserPlusViewportControl
  /** Present when the carrier can execute in the live guest (Electron webview). */
  readonly page?: BrowserPlusPageChannel
  /** @param target - validated HTTP(S) address; loading failures are published in state. */
  loadUrl(target: BrowserPlusTarget): void
  /** Move backward when the provider reports an available entry. */
  goBack(): void
  /** Move forward when the provider reports an available entry. */
  goForward(): void
  /** Reload the current address without creating a new history entry. */
  reload(): void
  /** @returns after the page, listeners and pending initialization have been released; repeated calls join disposal. */
  dispose(): Promise<void>
}

/**
 * Create idle navigation state without a page target.
 * @returns state before any page has been requested.
 */
export function emptyBrowserPlusFrame(): BrowserPlusFrameState {
  return { target: undefined, address: 'empty', loading: false, canGoBack: false, canGoForward: false,
    error: undefined, sandboxEnabled: undefined }
}
