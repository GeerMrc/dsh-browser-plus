/** Electron navigation and guest lifetime, independent from DOM placement. */
import { createSnapshotStore, type SnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { DesktopBrowserBridge, DesktopBrowserLeaseId } from '../../types.ts'
import type { ElectronPlusPresentation, WebviewElement } from './presentation.ts'
import { emptyBrowserPlusFrame, type BrowserPlusFrame, type BrowserPlusFrameState, type BrowserPlusPageChannel, type BrowserPlusLoadError } from '../browser/frame.ts'
import { BROWSER_PLUS_VIEWPORT_UAS, captureDefaultViewportUserAgent, defaultViewportUserAgentOr, sanitizeElectronUserAgent } from '../browser/viewport.ts'
import type { BrowserPlusPageOptions } from '../browser/page.ts'
import { browserPlusAddressCheckpoint, currentBrowserPlusTarget } from '../browser/persistence.ts'
import type { BrowserPlusHostPoint } from '../browser/menu.ts'
import { parseBrowserAddress, type BrowserPlusTarget } from '../browser/url.ts'

interface NavigationEvent extends Event { readonly isMainFrame: boolean }
interface LoadFailureEvent extends NavigationEvent {
  readonly errorCode: number
  readonly errorDescription: string
}
/** Electron webview context-menu params already arrive in host-window client coordinates (E-7 H1). */
interface ContextMenuEvent extends Event {
  readonly params: BrowserPlusHostPoint
}

/** Owns native history and translates Electron observations into common frame state. */
export class ElectronPlusWebViewImpl implements BrowserPlusFrame {
  private readonly store: SnapshotStore<BrowserPlusFrameState>
  private readonly lifetime = new AbortController()
  private guestLifetime: AbortController | undefined
  private element: WebviewElement | undefined
  private lease: DesktopBrowserLeaseId | undefined
  private workspaceKey: string | undefined
  private initializing: Promise<void> | undefined
  private ready = false
  private pending: BrowserPlusTarget | undefined
  private revision = 0
  private firstDocument = true
  /** Frame-level viewport mode (P4): stored before a guest exists; createElement presets it. */
  private viewportMode: 'free' | 'mobile' | 'pad' = 'free'
  /** A setMode touched THIS guest before dom-ready: its UA must not feed the default capture (SF-2). */
  private guestUserAgentTouched = false
  private checkpoint: BrowserPlusTarget | undefined
  private disposal: Promise<void> | undefined
  private attachment: AbortController | undefined
  private readonly releases = new Set<Promise<void>>()

  /**
   * @param options - saved address, persistence and source-tab opening callback.
   * @param bridge - main-process guest operations.
   * @param workspace - resolves the storage account once for this frame lifetime.
   * @param presentation - tag and Sidebar placement adapter.
   */
  constructor(private readonly options: BrowserPlusPageOptions, private readonly bridge: DesktopBrowserBridge,
    private readonly workspace: (signal: AbortSignal) => Promise<string>,
    private readonly presentation: ElectronPlusPresentation) {
    this.checkpoint = currentBrowserPlusTarget(options.initial)
    this.store = createSnapshotStore(emptyBrowserPlusFrame())
  }

  /** @returns immutable carrier-neutral navigation state. */
  getSnapshot = (): BrowserPlusFrameState => this.store.getSnapshot()
  /** @param listener - state invalidation. @returns unsubscribe callback. */
  subscribe = (listener: () => void): (() => void) => this.store.subscribe(listener)

  /** In-page execution against the live guest; rejects while no guest is attached. */
  /** Viewport size-mode control (P4): UA applies immediately; reload only when idle. */
  readonly viewport: BrowserPlusFrame['viewport'] = {
    setMode: (mode, size) => {
      this.viewportMode = mode
      this.guestUserAgentTouched = true
      void size // the constraint renders host-side (React viewport div); the carrier only owns the UA
      const element = this.element
      if (element === undefined) return // lazily-created guests pick the mode up via the createElement preset
      element.setUserAgent(mode === 'free' ? sanitizeElectronUserAgent(defaultViewportUserAgentOr(globalThis.navigator.userAgent)) : BROWSER_PLUS_VIEWPORT_UAS[mode]!)
      if (!this.store.getSnapshot().loading) this.reload()
    },
  }

  readonly page: BrowserPlusPageChannel = {
    runInPage: async (code: string): Promise<unknown> => {
      const element = this.element
      if (element === undefined) throw new Error('browser-plus page channel: no live guest')
      return await element.executeJavaScript(code)
    },
    insertCss: async (css: string): Promise<string> => {
      const element = this.element
      if (element === undefined) throw new Error('browser-plus page channel: no live guest')
      return await element.insertCSS(css)
    },
  }

  /** A physical mount may recreate a lost guest; ordinary Sidebar hiding never calls this. */
  attach(): void {
    if (this.lifetime.signal.aborted) return
    this.attachment = new AbortController()
    this.pending ??= this.store.getSnapshot().target
    if (this.pending !== undefined) {
      this.store.set({ ...this.store.getSnapshot(), address: 'requested', loading: true,
        canGoBack: false, canGoForward: false, error: undefined })
      this.initialize()
    }
  }

  /** Invalidate pending attachment before the containing DOM is removed. */
  detach(): void {
    this.attachment?.abort()
    this.attachment = undefined
    this.pending = this.store.getSnapshot().target
    void this.dropGuest()
  }

  /** @param target - validated address, loaded without replacing the guest. */
  loadUrl(target: BrowserPlusTarget): void {
    if (this.lifetime.signal.aborted) return
    const current = this.store.getSnapshot()
    if (this.ready && current.address === 'observed' && current.target?.url === target.url) {
      this.reload()
      return
    }
    this.revision++
    this.pending = target
    this.store.set({ ...current, target, address: 'requested', loading: true, error: undefined })
    this.persist(target)
    if (this.ready) this.loadPending()
    else this.initialize()
  }

  /** Move backward through Chromium history. */
  goBack(): void {
    if (this.store.getSnapshot().canGoBack) this.navigate('goBack')
  }

  /** Move forward through Chromium history. */
  goForward(): void {
    if (this.store.getSnapshot().canGoForward) this.navigate('goForward')
  }

  /** Reload the actual current page, or retry failed guest creation. */
  reload(): void {
    const current = this.store.getSnapshot()
    if (this.lifetime.signal.aborted || current.target === undefined) return
    if (!this.ready || current.error !== undefined) {
      this.revision++
      this.pending = current.target
      this.store.set({ ...current, loading: true, error: undefined })
      if (this.ready) this.loadPending()
      else this.initialize()
    } else this.navigate('reload')
  }

  /** @returns after pending initialization and the owned guest have been released. */
  dispose(): Promise<void> {
    if (this.disposal !== undefined) return this.disposal
    this.lifetime.abort()
    this.pending = undefined
    this.disposal = Promise.all([this.dropGuest(), this.initializing])
      .then(() => Promise.all(this.releases)).then(() => {})
    this.presentation.dispose()
    return this.disposal
  }

  private navigate(command: 'goBack' | 'goForward' | 'reload'): void {
    if (this.lifetime.signal.aborted || !this.ready || this.element === undefined) return
    this.revision++
    this.pending = undefined
    this.store.set({ ...this.store.getSnapshot(), loading: true, error: undefined })
    try { this.element[command]() }
    catch (error) { this.commandFailed(error) }
  }

  private initialize(): void {
    const attachment = this.attachment
    if (attachment === undefined || this.initializing !== undefined || this.element !== undefined || this.lifetime.signal.aborted) return
    const signal = AbortSignal.any([this.lifetime.signal, attachment.signal])
    this.initializing = this.createGuest(signal).catch(async (error: unknown) => {
      await this.dropGuest()
      if (!signal.aborted) this.commandFailed(error)
    }).finally(() => {
      this.initializing = undefined
      if (this.attachment !== attachment && this.pending !== undefined) this.initialize()
    })
  }

  private async createGuest(attachmentSignal: AbortSignal): Promise<void> {
    this.workspaceKey ??= await this.workspace(attachmentSignal)
    if (attachmentSignal.aborted) return
    const reservation = await this.bridge.acquire(this.workspaceKey)
    if (attachmentSignal.aborted) { await this.release(reservation.lease); return }
    this.lease = reservation.lease
    this.guestLifetime = new AbortController()
    const signal = AbortSignal.any([attachmentSignal, this.guestLifetime.signal])
    const presetUserAgent = this.viewportMode === 'free' ? undefined : BROWSER_PLUS_VIEWPORT_UAS[this.viewportMode]
    this.guestUserAgentTouched = false
    const element = this.presentation.createElement(reservation, presetUserAgent)
    this.element = element
    const unsubscribeOpen = this.bridge.onOpenRequested(reservation.lease, (url) => {
      if (this.element === element && !signal.aborted) this.options.openRequested(url)
    })
    signal.addEventListener('abort', unsubscribeOpen, { once: true })
    element.addEventListener('dom-ready', () => {
      // Lazy default capture (plan-011 stage-2 fix 1): only from a guest
      // created WITHOUT the useragent preset AND untouched by any setMode in
      // the creation->dom-ready window — a mode UA must never become the
      // "default" (stage-4 SF-2 probe).
      if (presetUserAgent === undefined && !this.guestUserAgentTouched) captureDefaultViewportUserAgent(element.getUserAgent())
      // T51: the capture stays RAW (the lazy-capture contract), and the first
      // real navigation leaves with the sanitized UA — about:blank keeps the
      // raw one, so nothing observes it externally.
      if (presetUserAgent === undefined) element.setUserAgent(sanitizeElectronUserAgent(element.getUserAgent()))
      this.ready = true
      this.observe(this.store.getSnapshot().address !== 'requested')
      this.loadPending()
    }, { signal })
    element.addEventListener('did-navigate', () => { this.observe(true) }, { signal })
    element.addEventListener('did-navigate-in-page', (event) => {
      if ((event as NavigationEvent).isMainFrame) this.observe(true)
    }, { signal })
    element.addEventListener('did-start-navigation', (event) => {
      if ((event as NavigationEvent).isMainFrame) {
        this.store.set({ ...this.store.getSnapshot(), loading: true, error: undefined })
      }
    }, { signal })
    for (const name of ['did-start-loading', 'did-stop-loading', 'page-title-updated']) {
      element.addEventListener(name, () => {
        this.observe(name === 'page-title-updated' && this.store.getSnapshot().address === 'observed')
      }, { signal })
    }
    element.addEventListener('did-fail-load', (event) => {
      const failure = event as LoadFailureEvent
      if (failure.isMainFrame && failure.errorCode !== -3) {
        this.failed({ code: failure.errorCode, description: failure.errorDescription })
      }
    }, { signal })
    element.addEventListener('context-menu', (event) => {
      // The custom menu below is the pane's only context menu: suppressing
      // Electron's default also removes the OS-level dim-behind it draws.
      event.preventDefault()
      if (this.element !== element || signal.aborted) return
      this.options.contextMenu({ x: (event as ContextMenuEvent).params.x, y: (event as ContextMenuEvent).params.y })
    }, { signal })
    for (const name of ['render-process-gone', 'destroyed']) {
      element.addEventListener(name, () => { void this.dropGuest(); this.failed() }, { signal })
    }
    this.presentation.present(element)
  }

  private loadPending(): void {
    const target = this.pending
    const element = this.element
    if (!this.ready || target === undefined || element === undefined) return
    const revision = this.revision
    this.pending = undefined
    void element.loadURL(target.url).catch((error: unknown) => {
      if (this.element !== element || this.lifetime.signal.aborted || this.revision !== revision) return
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ERR_ABORTED') return
      if (this.store.getSnapshot().error === undefined) this.commandFailed(error)
    })
  }

  private observe(committed: boolean): void {
    if (!this.ready || this.element === undefined || this.lifetime.signal.aborted) return
    try { this.observeReady(this.element, committed) }
    catch (error) { this.commandFailed(error) }
  }

  private observeReady(element: WebviewElement, committed: boolean): void {
    const current = this.store.getSnapshot()
    const parsed = committed ? parseBrowserAddress(element.getURL()) : undefined
    if (parsed?.ok && this.firstDocument) {
      // The lease-bearing bootstrap document is not a user history entry.
      element.clearHistory()
      this.firstDocument = false
    }
    let target = current.target
    let address = current.address
    if (parsed?.ok) {
      target = { ...parsed.target, title: element.getTitle() || parsed.target.title }
      address = 'observed'
      this.presentation.show(target.title)
    }
    const loading = current.error === undefined && element.isLoading()
    const canGoBack = element.canGoBack()
    const canGoForward = element.canGoForward()
    if (target?.url !== current.target?.url || target?.title !== current.target?.title || address !== current.address
      || loading !== current.loading || canGoBack !== current.canGoBack || canGoForward !== current.canGoForward) {
      this.store.set({ ...current, target, address, loading, canGoBack, canGoForward })
    }
    if (parsed?.ok && target !== undefined) this.persist(target)
  }

  private persist(target: BrowserPlusTarget): void {
    if (target.url === this.checkpoint?.url && target.title === this.checkpoint.title) return
    this.checkpoint = target
    this.options.persist(browserPlusAddressCheckpoint(target, this.revision))
  }

  private failed(error: BrowserPlusLoadError = { code: undefined, description: undefined }): void {
    if (this.lifetime.signal.aborted) return
    const current = this.store.getSnapshot()
    this.store.set({ ...current, loading: false, error,
      canGoBack: this.ready && current.canGoBack, canGoForward: this.ready && current.canGoForward })
  }

  private commandFailed(error: unknown): void {
    console.error('browser-plus guest operation failed', error)
    this.failed()
  }

  private dropGuest(): Promise<void> {
    this.guestLifetime?.abort()
    this.guestLifetime = undefined
    this.presentation.clear()
    this.element = undefined
    this.ready = false
    this.firstDocument = true
    const lease = this.lease
    this.lease = undefined
    return lease === undefined ? Promise.resolve() : this.release(lease)
  }

  private release(lease: DesktopBrowserLeaseId): Promise<void> {
    const released = this.bridge.release(lease)
      .catch((error: unknown) => { console.error('browser-plus guest release failed', error) })
      .finally(() => { this.releases.delete(released) })
    this.releases.add(released)
    return released
  }
}
