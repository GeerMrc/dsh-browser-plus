/** Carrier-independent tab commands and renderer-facing state. */
import { createSnapshotStore, type BoundActions, type SnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { TabId } from '@deepseek-ai/dsh-client-ui-dockkit'
import type { HostObservable } from '@deepseek-ai/dsh-client-ui-slots'
import type { BrowserPlusHostPoint } from './menu.ts'
import type { BrowserPlusPage, BrowserPlusPageFactory } from './page.ts'
import type { BrowserPlusFrameState, BrowserPlusPageChannel } from './frame.ts'
import { currentBrowserPlusTarget, type BrowserPlusTabState, type BrowserPlusTranslateTabFlag, type BrowserPlusViewportTabFlag } from './persistence.ts'
import { DEFAULT_VIEWPORT_SIZES, type BrowserPlusViewportMode } from './viewport.ts'
import type { BrowserPlusBookmarksFace } from '../bookmarks.ts'
import { injectPageLanguage } from '../translate/language-inject.ts'
import { clearSiteData } from '../translate/clear-site.ts'
import type { BrowserPlusStore } from './store.ts'
import { parseBrowserAddress, type BrowserPlusAddressFailure, type BrowserPlusTarget } from './url.ts'
import { BrowserPlusTranslateEngine, type BrowserPlusTranslateFaceLike } from '../translate/engine.ts'

/** Client-resolved translation settings read live at every invocation (T34 feeds the form). */
export interface BrowserPlusTranslateClientSettings {
  readonly enabled: boolean
  readonly mode: 'fulltext' | 'bilingual'
  readonly target: string
  readonly provider: 'google-free' | 'deepl' | 'bing-free' | 'dsh-llm' | 'auto'
  readonly deeplKey?: string
  readonly llmModel?: string
}

/** Translation dependencies injected into every controller occurrence. */
export interface BrowserPlusTranslateDeps {
  readonly face: () => BrowserPlusTranslateFaceLike | undefined
  readonly settings: () => BrowserPlusTranslateClientSettings
}

/** Live per-tab translation status (transient; the flag persists separately). */
export interface BrowserPlusTranslationState {
  readonly status: 'off' | 'running' | 'done'
  readonly mode: 'fulltext' | 'bilingual'
  /** Resolved target language of the current/last run (label source for T35 UI). */
  readonly target: string | undefined
  readonly progress: { readonly done: number; readonly total: number | undefined } | undefined
  readonly error: { readonly code: string; readonly message: string } | undefined
}

/** Resolved viewport constraint for the current tab (P4); free carries zeros. */
export interface BrowserPlusViewportState {
  readonly mode: BrowserPlusViewportMode
  readonly width: number
  readonly height: number
}

/** Live tab state; navigation comes from its provider and draft validation stays local. */
export interface BrowserPlusControllerState {
  readonly frame: BrowserPlusFrameState
  /** Saved address offered for explicit restoration before any page has been requested. */
  readonly restoreTarget: BrowserPlusTarget | undefined
  readonly addressFailure: BrowserPlusAddressFailure | undefined
  readonly addressRevision: number
  readonly translation: BrowserPlusTranslationState
  readonly viewport: BrowserPlusViewportState
  /** Agent-profile flag (T53): the title renders an isolation badge when set. */
  readonly isolated?: boolean
}

/** Construction inputs for one tab occurrence. */
export interface BrowserPlusControllerOptions {
  readonly tabId: TabId
  readonly signal: AbortSignal
  readonly applicationOrigin: string
  readonly initial: BrowserPlusTabState | undefined
  /** Agent-profile flag (T53): creation params or persisted state feed it. */
  readonly isolated?: boolean
  readonly actions: BoundActions<BrowserPlusStore>
  readonly createPage: BrowserPlusPageFactory
  readonly openTab: (url: string) => void
  /** Translation face and settings; absent deps disable translation commands. */
  readonly translate?: BrowserPlusTranslateDeps
  /** Live viewport size resolver (T42 settings); defaults to the T40a sizes. */
  readonly viewportSizes?: () => { mobile: { width: number; height: number }; pad: { width: number; height: number } }
  /** Preferred guest page language (T51); '' disables the override. */
  readonly pageLanguage?: () => string
}

/** Compare URLs ignoring the fragment: a hash-only in-page edge is the same document (T55). */
const sameDocumentUrl = (a: string | undefined, b: string | undefined): boolean => {
  if (a === undefined || b === undefined) return false
  return a.split('#')[0] === b.split('#')[0]
}

/** Owns input validation and page lifetime without inspecting the carrier type. */
export class BrowserPlusController implements HostObservable<BrowserPlusControllerState> {
  private readonly page: BrowserPlusPage
  private readonly store: SnapshotStore<BrowserPlusControllerState>
  private readonly unsubscribe: () => void
  private actions: BoundActions<BrowserPlusStore>
  private checkpoint: BrowserPlusTabState | undefined
  private started = false
  private disposed = false
  private disposal: Promise<void> | undefined
  private readonly abort = (): void => { void this.dispose() }
  private readonly contextMenuListeners = new Set<(point: BrowserPlusHostPoint) => void>()
  private translateFlag: BrowserPlusTranslateTabFlag | undefined
  private viewportFlag: BrowserPlusViewportTabFlag | undefined
  private readonly viewportSizes: () => { mobile: { width: number; height: number }; pad: { width: number; height: number } }
  private readonly pageLanguage: (() => string) | undefined
  private translateCancel: AbortController | undefined
  /** Why the current in-flight run was cancelled; per-run, reset with translateCancel. */
  private runCancelReason: 'user' | 'navigation' | undefined
  private translateUrl: string | undefined
  private readonly translateEngine: BrowserPlusTranslateEngine | undefined
  private readonly translateDeps: BrowserPlusTranslateDeps | undefined

  /** @param options - identity, persistence, page factory, source-tab navigation, and translation deps. */
  constructor(private readonly options: BrowserPlusControllerOptions) {
    this.actions = options.actions
    this.checkpoint = options.initial
    // Durable data is untrusted: a tampered persisted mode is dropped whole
    // rather than clamped half-way (an enabled flag we did not verify never
    // auto-triggers a run).
    this.translateFlag = options.initial?.translate !== undefined
      && options.initial.translate.mode !== 'fulltext' && options.initial.translate.mode !== 'bilingual'
      ? undefined
      : options.initial?.translate
    this.translateDeps = options.translate
    this.isolated = options.isolated === true || options.initial?.isolated === true
    this.viewportSizes = options.viewportSizes ?? (() => DEFAULT_VIEWPORT_SIZES)
    this.pageLanguage = options.pageLanguage
    // Durable data is untrusted: a tampered persisted mode drops to free.
    this.viewportFlag = options.initial?.viewport !== undefined
      && options.initial.viewport.mode !== 'free' && options.initial.viewport.mode !== 'mobile' && options.initial.viewport.mode !== 'pad'
      ? undefined
      : options.initial?.viewport
    this.page = options.createPage({
      initial: options.initial,
      isolated: this.isolated,
      persist: (state) => {
        if (this.disposed) return
        this.checkpoint = state
        this.actions.replace(options.tabId, this.withTabFlags(state))
      },
      openRequested: (value) => {
        if (this.disposed) return
        const result = parseBrowserAddress(value, options.applicationOrigin)
        if (!result.ok) { this.addressFailed(result.reason); return }
        options.openTab(result.target.url)
      },
      contextMenu: (point) => {
        if (this.disposed) return
        for (const listener of this.contextMenuListeners) listener(point)
      },
    })
    const channel = this.page.frame.page
    if (this.translateDeps !== undefined && channel !== undefined) {
      this.translateEngine = new BrowserPlusTranslateEngine(channel, this.translateDeps.face)
    }
    this.pageChannel = channel
    this.store = createSnapshotStore({
      frame: this.page.frame.getSnapshot(),
      restoreTarget: currentBrowserPlusTarget(this.checkpoint), addressFailure: undefined, addressRevision: 0,
      translation: { status: 'off', mode: this.translateFlag?.mode ?? 'fulltext', target: undefined, progress: undefined, error: undefined },
      viewport: this.viewportStateOf(this.viewportFlag?.mode ?? 'free'),
      ...(this.isolated ? { isolated: true } : {}),
    })
    if (this.viewportFlag !== undefined && this.viewportFlag.mode !== 'free') {
      // Persisted non-free mode: apply before/onto the guest (the carrier
      // presets createElement or applies live; plan-011 T40).
      this.page.frame.viewport?.setMode(this.viewportFlag.mode, this.sizeOf(this.viewportFlag.mode))
    }
    this.unsubscribe = this.page.frame.subscribe(() => {
      if (this.disposed) return
      const current = this.store.getSnapshot()
      const frame = this.page.frame.getSnapshot()
      const changed = frame.target?.url !== current.frame.target?.url
      this.store.set({ frame, restoreTarget: frame.target === undefined ? currentBrowserPlusTarget(this.checkpoint) : undefined,
        addressFailure: changed ? undefined : current.addressFailure,
        addressRevision: current.addressRevision + Number(changed),
        translation: current.translation,
        viewport: current.viewport,
        isolated: current.isolated })
      this.invalidateTranslationOnNavigationStart(current.frame.loading, frame.loading)
      this.maybeAutoRetranslate()
      this.maybeInjectPageLanguage(frame)
    })
    options.signal.addEventListener('abort', this.abort, { once: true })
  }

  /** @returns immutable state for the toolbar. */
  getSnapshot = (): BrowserPlusControllerState => this.store.getSnapshot()
  /** @param listener - state invalidation. @returns unsubscribe callback. */
  subscribe = (listener: () => void): (() => void) => this.store.subscribe(listener)

  /**
   * Subscribe to translated right-click positions for the context menu.
   * @param listener - host-coordinate right-click point.
   * @returns unsubscribe callback.
   */
  readonly onContextMenu = (listener: (point: BrowserPlusHostPoint) => void): (() => void) => {
    this.contextMenuListeners.add(listener)
    return () => { this.contextMenuListeners.delete(listener) }
  }

  /**
   * Attach the page without transferring ownership of its tab occurrence.
   * @param viewportId - mounted content container.
   * @returns physical attachment cleanup only.
   */
  mount(viewportId: string): () => void {
    this.publishSaved()
    return this.page.presentation.mount(viewportId)
  }

  /**
   * Consume initial navigation once; a saved checkpoint alone never starts a page.
   * @param initialUrl - explicit typed-open address, or absence.
   */
  start(initialUrl: string | undefined): void {
    if (this.started || this.disposed) return
    this.started = true
    if (initialUrl !== undefined) this.loadUrl(initialUrl)
  }

  /** Load the saved address only after an explicit restore action. */
  restore(): void {
    const target = this.store.getSnapshot().restoreTarget
    if (target !== undefined) this.loadUrl(target.url)
  }

  /**
   * Validate an address before navigation, publishing invalid input for correction.
   * @param value - address-bar or typed-open input.
   */
  loadUrl(value: string): void {
    if (this.disposed) return
    const parsed = parseBrowserAddress(value, this.options.applicationOrigin)
    if (!parsed.ok) { this.addressFailed(parsed.reason); return }
    this.command(() => { this.page.frame.loadUrl(parsed.target) })
  }

  /** Delegate Back to the page's navigation provider. */
  goBack(): void { this.command(() => { this.page.frame.goBack() }) }
  /** Delegate Forward to the page's navigation provider. */
  goForward(): void { this.command(() => { this.page.frame.goForward() }) }
  /** Restore a saved address, or reload the already requested page. */
  reload(): void {
    if (this.store.getSnapshot().restoreTarget !== undefined) this.restore()
    else this.command(() => { this.page.frame.reload() })
  }

  /**
   * The single translation trigger every surface converges on (T33): off →
   * running, running → cancel, done → restore. A disabled setting is a no-op.
   */
  toggleTranslate(): void {
    const current = this.store.getSnapshot().translation
    if (current.status === 'running') {
      this.runCancelReason = 'user'
      this.translateCancel?.abort()
      return
    }
    if (current.status === 'done') {
      this.restoreOriginal()
      return
    }
    void this.startTranslation(this.translateDeps?.settings().mode ?? 'fulltext')
  }

  /**
   * Revert to the pristine original document and switch the flag off. A
   * fresh document is the only reliable revert: the injected script's node
   * cache detaches on SPA rebuilds, so in-page restore misses visible text
   * (T54) — the user asked for the automatic reload. A navigation already in
   * flight IS that fresh document; reloading then would hijack the click.
   */
  /**
   * Clear the current origin's JS-reachable data and reload (T52): the reload
   * is the visible confirmation; failures (no guest) settle silently — the
   * next successful navigation re-enables the entry.
   */
  async clearSiteData(): Promise<void> {
    if (this.disposed || this.pageChannel === undefined) return
    const frame = this.store.getSnapshot().frame
    if (frame.target === undefined || frame.address !== 'observed') return
    try {
      await clearSiteData(this.pageChannel)
    } catch (_error) {
      // The guest may already be gone; nothing to clear.
      return
    }
    if (!this.disposed && !this.store.getSnapshot().frame.loading) this.reload()
  }

  restoreOriginal(): void {
    // Converge BEFORE any frame interaction (T49 discipline): no later edge
    // may resurrect what the user just reverted.
    this.translateFlag = { enabled: false, mode: this.store.getSnapshot().translation.mode }
    this.translateUrl = undefined
    this.setTranslation({ status: 'off', mode: this.translateFlag.mode, target: undefined, progress: undefined, error: undefined })
    this.persistTabFlags()
    if (!this.disposed && !this.store.getSnapshot().frame.loading) this.page.frame.reload()
  }

  private sizeOf(mode: BrowserPlusViewportMode): { width: number; height: number } {
    return mode === 'free' ? { width: 0, height: 0 } : this.viewportSizes()[mode]
  }

  private viewportStateOf(mode: BrowserPlusViewportMode): BrowserPlusViewportState {
    return { mode, ...this.sizeOf(mode) }
  }

  /**
   * Switch this tab's viewport size mode (P4): state and the per-tab flag
   * converge synchronously, then the carrier applies the UA immediately and
   * reloads only when no navigation is in flight — never through command()
   * (the addressRevision bump would wipe a half-typed address draft).
   * @param mode - target mode.
   */
  setViewportMode(mode: BrowserPlusViewportMode): void {
    if (this.disposed) return
    this.viewportFlag = { mode }
    this.store.set({ ...this.store.getSnapshot(), viewport: this.viewportStateOf(mode) })
    this.persistTabFlags()
    this.page.frame.viewport?.setMode(mode, this.sizeOf(mode))
  }

  /**
   * Re-apply custom sizes to a constrained tab (T42 instant effect): pure
   * host-CSS state update — no mode change, no carrier round trip.
   * @param width - new constraint width.
   * @param height - new constraint height (cap semantics live in the view).
   */
  setViewportSize(width: number, height: number): void {
    if (this.disposed) return
    const current = this.store.getSnapshot().viewport
    if (current.mode === 'free') return
    this.store.set({ ...this.store.getSnapshot(), viewport: { mode: current.mode, width, height } })
  }

  /** Re-read the size resolver for the current mode (the settings subscription path). */
  refreshViewportSizes(): void {
    if (this.disposed) return
    const current = this.store.getSnapshot().viewport
    if (current.mode === 'free') return
    const next = this.sizeOf(current.mode)
    if (next.width !== current.width || next.height !== current.height) this.setViewportSize(next.width, next.height)
  }

  /**
   * Run one translation pass. Explicit triggers use the live settings mode;
   * automatic re-translations reuse the tab's persisted mode (T33 restart
   * semantics: the tab keeps the layout it was translated with).
   * @param mode - layout mode for this pass.
   */
  private async startTranslation(mode: 'fulltext' | 'bilingual'): Promise<void> {
    const deps = this.translateDeps
    const engine = this.translateEngine
    if (deps === undefined || engine === undefined) {
      this.setTranslation({ ...this.store.getSnapshot().translation, status: 'off',
        error: { code: 'browserPlusTranslate/engine-page', message: 'this tab has no live page channel' } })
      return
    }
    const settings = deps.settings()
    if (!settings.enabled) return
    this.translateFlag = { enabled: true, mode }
    // A run against a document being replaced dies with it (the script lands
    // in the dying document and the settle carries no retrigger): converge
    // the flag and let the load-complete edge start the clean run (T54).
    if (this.store.getSnapshot().frame.loading) {
      this.persistTabFlags()
      return
    }
    this.translateCancel = new AbortController()
    this.runCancelReason = undefined
    this.setTranslation({ status: 'running', mode, target: settings.target, progress: undefined, error: undefined })
    this.persistTabFlags()
    const result = await engine.run(mode, settings, {
      onProgress: progress => {
        if (this.disposed) return
        this.setTranslation({ ...this.store.getSnapshot().translation, progress })
      },
    }, this.translateCancel.signal)
    if (this.disposed) return
    if (result.ok) {
      this.translateUrl = this.store.getSnapshot().frame.target?.url
      this.setTranslation({ status: 'done', mode, target: settings.target, progress: { done: result.segments, total: result.segments }, error: undefined })
      return
    }
    const cancelled = result.error.code === 'gateway/cancelled'
    if (this.runCancelReason === 'user') {
      // The user stopped this tab (RC-6): converge the flag BEFORE anything
      // async so no later frame edge resurrects the run, and never retrigger.
      this.translateFlag = { enabled: false, mode }
      this.translateUrl = undefined
      this.persistTabFlags()
      if (result.applied !== undefined && result.applied > 0) {
        // Pages already written into the document get reverted (T50): the
        // user's stop means "back to the original page", not a half-translated freeze.
        this.restoreOriginal()
        return
      }
      this.setTranslation({ status: 'off', mode, target: settings.target, progress: undefined, error: undefined })
      return
    }
    this.setTranslation({ status: 'off', mode, target: settings.target, progress: undefined, error: cancelled ? undefined : result.error })
    // A navigation-interrupted run settles after the fresh document's load
    // edge has often already passed (blocked then on running) — one
    // settle-time retrigger closes that missed window (RC-1). Non-navigation
    // errors never retrigger: a persistent provider failure must not loop.
    if (cancelled || this.runCancelReason === 'navigation') this.maybeAutoRetranslate()
  }

  /**
   * T39 + plan-009: a navigation that just started destroys the guest
   * document, so any finished translation is stale the moment loading leaves
   * false — drop the freshness marker and the done badge. An in-flight run
   * cancels UNCONDITIONALLY (RC-1: this used to hide behind the translateUrl
   * guard, which is provably undefined while running, so navigation never
   * aborted anything and the orphaned run settled against the destroyed
   * document); the navigation marker keeps its settle on the retrigger path.
   * The address often stays 'observed' across this edge, so this must run
   * BEFORE maybeAutoRetranslate, which separately refuses to fire while
   * loading.
   */
  private invalidateTranslationOnNavigationStart(wasLoading: boolean, loading: boolean): void {
    if (wasLoading || !loading) return
    // E2 (stage-4): the fresh document needs a fresh language override — a
    // same-URL reload would otherwise dedupe and leave the override absent.
    this.injectedLanguageUrl = undefined
    const translation = this.store.getSnapshot().translation
    if (translation.status === 'running') {
      this.runCancelReason ??= 'navigation'
      this.translateCancel?.abort()
      return // translateUrl is undefined while running; the settle converges
    }
    if (this.translateUrl === undefined) return
    this.translateUrl = undefined
    this.setTranslation({ ...translation, status: 'off', progress: undefined, error: undefined })
  }

  /** T51: after a main-frame document settles, apply the language override
   * (JS-detection layer; see language-inject.ts for the honest scope). */
  private maybeInjectPageLanguage(frame: BrowserPlusFrameState): void {
    const language = this.pageLanguage?.()
    if (language === undefined || language === '' || this.pageChannel === undefined) return
    // T55: inject at navigation COMMIT (did-navigate observe) — not after the
    // load settles — so client-side language detection scripts read the
    // override earlier; the pre-commit rising edge injects once into the
    // about-to-die document, which is harmless (side-effect-free script).
    if (frame.target === undefined || frame.address !== 'observed') return
    const url = frame.target.url
    if (this.injectedLanguageUrl === url && this.injectedLanguageValue === language) return
    this.injectedLanguageUrl = url
    this.injectedLanguageValue = language
    void injectPageLanguage(this.pageChannel!, language).catch(() => {
      // The guest may already be gone; the next navigation retries.
      this.injectedLanguageUrl = undefined
    })
  }

  private pageChannel: BrowserPlusPageChannel | undefined
  /** Agent-profile flag (T53): read-only after construction; rides persistence. */
  private readonly isolated: boolean
  private injectedLanguageUrl: string | undefined
  private injectedLanguageValue: string | undefined

  private maybeAutoRetranslate(): void {
    if (this.translateFlag?.enabled !== true) return
    if (this.store.getSnapshot().translation.status === 'running') return
    if (this.translateEngine === undefined) return
    const frame = this.store.getSnapshot().frame
    if (frame.loading) return
    // A failed load left an errored document: translating it is waste and
    // noise — the next successful navigation retriggers on its own (T55).
    if (frame.error !== undefined) return
    if (frame.target === undefined || frame.address !== 'observed') return
    if (sameDocumentUrl(frame.target.url, this.translateUrl)) return
    void this.startTranslation(this.translateFlag.mode)
  }

  private setTranslation(translation: BrowserPlusTranslationState): void {
    this.store.set({ ...this.store.getSnapshot(), translation })
  }

  private withTabFlags(state: BrowserPlusTabState): BrowserPlusTabState {
    return {
      ...state,
      ...(this.translateFlag === undefined ? {} : { translate: this.translateFlag }),
      ...(this.viewportFlag === undefined ? {} : { viewport: this.viewportFlag }),
    }
  }

  private persistTabFlags(): void {
    if (this.disposed || this.checkpoint === undefined) return
    this.actions.replace(this.options.tabId, this.withTabFlags(this.checkpoint))
  }

  /**
   * Redirect future checkpoint writes to a replacement Session binding.
   * @param actions - replacement persistence writer.
   */
  rebind(actions: BoundActions<BrowserPlusStore>): void { this.actions = actions }

  /**
   * Release the page and detach occurrence and state listeners.
   * @returns after page teardown; repeated callers join the same disposal.
   */
  dispose(): Promise<void> {
    if (this.disposal !== undefined) return this.disposal
    this.disposed = true
    this.options.signal.removeEventListener('abort', this.abort)
    this.unsubscribe()
    this.disposal = this.page.frame.dispose()
    return this.disposal
  }

  private publishSaved(): void {
    if (this.checkpoint !== undefined) this.actions.replace(this.options.tabId, this.withTabFlags(this.checkpoint))
  }

  private addressFailed(reason: BrowserPlusAddressFailure): void {
    this.store.set({ ...this.store.getSnapshot(), addressFailure: reason })
  }

  private command(run: () => void): void {
    if (this.disposed) return
    const current = this.store.getSnapshot()
    this.store.set({ ...current, addressFailure: undefined, addressRevision: current.addressRevision + 1 })
    run()
  }
}

/** Values available once a Sidebar body has committed its content container. */
export interface BrowserPlusMountRequest {
  readonly tabId: TabId
  readonly signal: AbortSignal
  readonly viewportId: string
  readonly applicationOrigin: string
  readonly initial: BrowserPlusTabState | undefined
  readonly initialUrl: string | undefined
  /** Agent-profile flag from creation params (T53). */
  readonly isolated?: boolean
  readonly openTab: (url: string) => void
}

/** Plain Slot callbacks and a framework-bound state source, not a desktop protocol. */
export interface BrowserPlusInjected {
  readonly keyedHooks: {
    readonly browserState: (key: string) => HostObservable<BrowserPlusControllerState> | undefined
  }
  /** @param request - committed tab and container. @returns ends physical attachment without closing the tab. */
  mount(request: BrowserPlusMountRequest): () => void
  /** @returns after every page has been disposed. */
  dispose(): Promise<void>
  /** @param actions - writer from a recreated Session binding. */
  rebind(actions: BoundActions<BrowserPlusStore>): void
  /** @param tabId - owning tab. @param value - address input. */
  loadUrl(tabId: TabId, value: string): void
  /** @param tabId - tab whose saved address the user requested to restore. */
  restore(tabId: TabId): void
  /** @param tabId - owning tab. */
  goBack(tabId: TabId): void
  /** @param tabId - tab whose saved address the user requested to restore. */
  goForward(tabId: TabId): void
  /** Restore a saved address or reload its page. @param tabId - owning tab. */
  reload(tabId: TabId): void
  /** @param tabId - owning tab. @param listener - right-click host point. @returns unsubscribe callback. */
  onContextMenu(tabId: TabId, listener: (point: BrowserPlusHostPoint) => void): () => void
  /** The single translation trigger (toolbar icon / menu entry / shortcut all land here). @param tabId - owning tab. */
  toggleTranslate(tabId: TabId): void
  /** Revert translations and disable re-translation for the tab. @param tabId - owning tab. */
  restoreOriginal(tabId: TabId): void
  /** Clear this tab's current-origin JS-reachable site data, then reload. @param tabId - owning tab. */
  clearSiteData(tabId: TabId): void
  /** Switch the tab's viewport size mode (P4). @param tabId - owning tab. @param mode - target mode. */
  setViewportMode(tabId: TabId, mode: BrowserPlusViewportMode): void
  /** Re-apply custom sizes to a constrained tab (T42 instant effect). @param tabId - owning tab. @param width - constraint width. @param height - constraint height. */
  setViewportSize(tabId: TabId, width: number, height: number): void
  /** Re-read the size resolver for this tab's current mode (T42 settings subscription). @param tabId - owning tab. */
  refreshViewportSizes(tabId: TabId): void
  /** Re-read sizes for EVERY live tab of this session (the settings watcher entry). */
  refreshAllViewportSizes(): void
  /** Effective key labels from the shortcuts catalog, when served (tooltips and menu entries). */
  navShortcut?(id: string): { readonly keys: readonly string[]; readonly aria?: string } | undefined
  /** Live global bookmark face (plan-015 T50); the apply scope owns the store. */
  bookmarks: BrowserPlusBookmarksFace
}

/**
 * Own tab-occurrence controllers behind Session-scoped callbacks.
 * @param actions - persisted view-state writer.
 * @param createPage - composition-selected provider.
 * @param isTabOpen - authoritative layout membership, independent of mounted bodies and plugin lifetime.
 * @param translate - face and settings deps flowing into every occurrence.
 * @returns tab callbacks.
 */
export function createBrowserPlusControllers(actions: BoundActions<BrowserPlusStore>, createPage: BrowserPlusPageFactory,
  isTabOpen: (tabId: TabId) => boolean, translate?: BrowserPlusTranslateDeps, viewportSizes?: () => { mobile: { width: number; height: number }; pad: { width: number; height: number } }, bookmarks?: BrowserPlusBookmarksFace, pageLanguage?: () => string, isolated?: boolean): BrowserPlusInjected {
  const bookmarksFace: BrowserPlusBookmarksFace = bookmarks ?? {
    getSnapshot: () => ({ root: { id: 'root', kind: 'folder', title: '', children: [] } }),
    subscribe: () => () => {},
    addBookmark: () => {}, createFolder: () => {}, renameNode: () => {}, setNote: () => {}, removeNode: () => {}, moveNode: () => {}, clearAll: () => {},
  }
  let currentActions = actions
  const controllers = new Map<TabId, {
    readonly signal: AbortSignal
    readonly controller: BrowserPlusController
    readonly forget: () => void
  }>()
  const controller = (id: TabId): BrowserPlusController | undefined => controllers.get(id)?.controller
  return {
    keyedHooks: { browserState: key => controller(key as TabId) },
    mount(request) {
      const { tabId, signal } = request
      if (signal.aborted) return () => {}
      let held = controllers.get(tabId)
      if (held?.signal !== signal) {
        if (held !== undefined) {
          held.signal.removeEventListener('abort', held.forget)
          void held.controller.dispose()
        }
        const created = new BrowserPlusController({ ...request, actions: currentActions, createPage,
          ...(translate === undefined ? {} : { translate }), ...(viewportSizes === undefined ? {} : { viewportSizes }), ...(pageLanguage === undefined ? {} : { pageLanguage }), ...(isolated === true ? { isolated: true } : {}) })
        const forget = (): void => {
          controllers.delete(tabId)
          // Plugin unload also aborts occurrences; only layout removal deletes saved navigation.
          if (!isTabOpen(tabId)) currentActions.forget(tabId)
        }
        held = { signal, controller: created, forget }
        controllers.set(tabId, held)
        signal.addEventListener('abort', forget, { once: true })
      }
      const hide = held.controller.mount(request.viewportId)
      held.controller.start(request.initialUrl)
      return hide
    },
    dispose: async () => {
      const pending = [...controllers.values()].map(({ signal, controller, forget }) => {
        signal.removeEventListener('abort', forget)
        return controller.dispose()
      })
      controllers.clear()
      await Promise.all(pending)
    },
    rebind: (actions) => {
      currentActions = actions
      for (const { controller } of controllers.values()) controller.rebind(actions)
    },
    loadUrl: (id, value) => { controller(id)?.loadUrl(value) },
    restore: (id) => { controller(id)?.restore() },
    goBack: (id) => { controller(id)?.goBack() },
    goForward: (id) => { controller(id)?.goForward() },
    reload: (id) => { controller(id)?.reload() },
    onContextMenu: (id, listener) => controller(id)?.onContextMenu(listener) ?? (() => {}),
    toggleTranslate: (id) => { controller(id)?.toggleTranslate() },
    restoreOriginal: (id) => { controller(id)?.restoreOriginal() },
    clearSiteData: (id) => { void controller(id)?.clearSiteData() },
    setViewportMode: (id, mode) => { controller(id)?.setViewportMode(mode) },
    setViewportSize: (id, width, height) => { controller(id)?.setViewportSize(width, height) },
    refreshViewportSizes: (id) => { controller(id)?.refreshViewportSizes() },
    refreshAllViewportSizes: () => { for (const { controller } of controllers.values()) controller.refreshViewportSizes() },
    bookmarks: bookmarksFace,
  }
}
