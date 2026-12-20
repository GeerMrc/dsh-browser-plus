// Client half entry, served at the plugin's /client.js path under /plugins/
// and loaded by the DSH browser module loader. The build wraps this module in the
// window.__ModuleLoader__.load factory contract (ADR-003); the registration
// id is the package name (@maricgeer scope since takeover B7).
// T13.5 scope: assemble the carrier stack behind the scaffold body — bridge
// detection, per-session controllers, store-backed seats, keepMounted.
import type { Context } from '@deepseek-ai/cordis'
import { createSnapshotStore, type BoundActions } from '@deepseek-ai/dsh-client-store'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import type { DesktopBrowserBridge } from '../types.ts'
import { BROWSER_PLUS_ID, browserPlusDefinition } from './definition.ts'
import { BrowserPlusBody, BrowserPlusDegradedBody } from './view/BrowserPlusBody.tsx'
import { BrowserPlusTitle } from './view/BrowserPlusTitle.tsx'
import { en, zh } from './locales.ts'
import { registerBrowserPlusSettings } from './settings.ts'
import { registerBrowserPlusShortcuts, type BrowserPlusShortcutLabel } from './shortcuts.ts'
import { createTranslateGate, mountBrowserPlusTranslate } from './remote-translate.ts'
import { createBrowserPlusControllers, type BrowserPlusInjected, type BrowserPlusTranslateDeps } from './browser/controller.ts'
import type { BrowserPlusPageFactory } from './browser/page.ts'
import { createBrowserPlusStore, type BrowserPlusStore } from './browser/store.ts'
import { resolveTranslateSettings, type BrowserPlusTranslateConfigView } from './translate/settings.ts'
import { createViewportSizesWatcher, DEFAULT_VIEWPORT_SIZES } from './browser/viewport.ts'
import { createBrowserPlusBookmarksStore, type BrowserPlusBookmarksFace } from './bookmarks.ts'
import { bookmarkDisplayStore } from './bookmark-display.ts'
import { translateEnabledStore } from './translate-enabled.ts'
import { flattenModelCatalogOptions, type ModelCatalogWire } from './translate/model-catalog.ts'
import { createElectronPlusPage } from './electron/pages.ts'
import { browserPlusWorkspace } from './electron/workspace.ts'

declare module '@deepseek-ai/dsh-client-ui-sidebar-right/client' {
  interface SidebarRightTabParamsMap {
    /** Optional initial Browser URL (identical re-declaration is legal). */
    browser: { readonly url?: string; readonly isolated?: boolean }
  }
}

/** Required services; shortcuts is optional and injected lazily below. */
export const inject = ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs']

/** Register the enhanced Browser type, guide entry, body, title, and shortcuts. */
export function apply(ctx: Context): void {
  const namespace = 'browserPlus'
  const t = ctx.locale.bind(namespace)
  // D-2 lift: the session->controller registry lives at plugin scope so nav
  // shortcut resolves reach live tabs; the label store feeds tooltips/menus.
  const navRegistry = new Map<string, BrowserPlusInjected>()
  const navShortcutStore = createSnapshotStore<Record<string, BrowserPlusShortcutLabel>>({})
  registerBrowserPlusShortcuts(ctx, t, navRegistry, navShortcutStore)
  // T50: the GLOBAL bookmark store lives at apply scope (root persistence key,
  // cross-session) and reaches tabs as a LIVE face through the inject seam —
  // a captured snapshot would stale across tabs (the BL-1 value-capture class).
  const bookmarksStore = createBrowserPlusBookmarksStore().create()
  const bookmarksFace: BrowserPlusBookmarksFace = {
    getSnapshot: (): ReturnType<typeof bookmarksStore.getSnapshot> => bookmarksStore.getSnapshot(),
    subscribe: (listener) => bookmarksStore.subscribe(listener),
    addBookmark: (parentId, url, title, note) => { bookmarksStore.actions.addBookmark(parentId, url, title, note) },
    createFolder: (parentId, title) => { bookmarksStore.actions.createFolder(parentId, title) },
    renameNode: (id, title) => { bookmarksStore.actions.renameNode(id, title) },
    setNote: (id, note) => { bookmarksStore.actions.setNote(id, note) },
    removeNode: (id) => { bookmarksStore.actions.removeNode(id) },
    moveNode: (id, parentId) => { bookmarksStore.actions.moveNode(id, parentId) },
    clearAll: () => { bookmarksStore.actions.clearAll() },
  }
  // T30: the translation Remote mounts lazily; the gate feeds the P3 engine.
  const translate = createTranslateGate()
  mountBrowserPlusTranslate(ctx, translate.setFace)
  // T33/T34: live settings view — the served form publishes raw config values
  // into the resolver; while unserved it falls back to the frozen defaults.
  let servedConfig: (() => Partial<BrowserPlusTranslateConfigView> | undefined) = () => undefined
  // T38: model options for the dsh-llm row come from the session model catalog
  // (RemoteResult envelope unwrapped by flattenModelCatalogOptions — stage-5 C-1).
  let loadModelOptions: () => Promise<readonly { value: string; label: string }[]> = async () => []
  // remote.models is a separate cordis service key (the models namespace is
  // traced by the host's settings controller): without it in the inject list
  // the .models read on the remote proxy throws — the alpha.14/15 model row
  // was unreachable for exactly this reason (stage-5 C-1 fixed the envelope,
  // not the channel; R25 moved the catalog from remote.session.modelCatalog
  // to remote.models.catalog per the 0.2.3-alpha.3 upgrade guide).
  ctx.inject(['remote', 'remote.models'], (scope) => {
    const catalog: () => Promise<unknown> = (scope as Context & { remote: { models: { catalog(): Promise<unknown> } } }).remote.models.catalog
    loadModelOptions = async () => flattenModelCatalogOptions(await catalog() as ModelCatalogWire | undefined)
  })
  let servedViewport: () => { mobile: { width: number; height: number }; pad: { width: number; height: number } } = () => DEFAULT_VIEWPORT_SIZES
  registerBrowserPlusSettings(ctx, t, (form, scope) => {
    servedConfig = () => form.getSnapshot().value?.translate
    // T57: the bookmark display preference reaches the body through the
    // apply-scope snapshot store (navShortcut precedent — the body has no
    // settings access); unserved stays 'menu'.
    const syncDisplay = (): void => {
      const display = form.getSnapshot().value?.web?.bookmarkDisplay
      bookmarkDisplayStore.set({ display: display === 'bar' ? 'bar' : 'menu' })
    }
    syncDisplay() // ConfigForm.subscribe replays nothing — seed the store now
    // T59: same seeding rule — the body's translate affordances read this store.
    const syncTranslateEnabled = (): void => {
      translateEnabledStore.set({ enabled: form.getSnapshot().value?.translate?.enabled ?? true })
    }
    syncTranslateEnabled()
    // T42 instant effect: custom sizes are re-read live at every resolution,
    // and a real change fans out to every constrained tab of every session.
    servedViewport = () => {
      const viewport = form.getSnapshot().value?.viewport
      return viewport === undefined ? DEFAULT_VIEWPORT_SIZES : {
        mobile: { width: viewport.mobileWidth, height: viewport.mobileHeight },
        pad: { width: viewport.padWidth, height: viewport.padHeight },
      }
    }
    // Takeover B1b: the three form subscriptions ride the injection scope's
    // effect so its disposer unsubscribes them (plugin teardown or a
    // configForms re-injection must not leak live-listeners into a dead form).
    scope.effect(() => {
      const stopDisplay = form.subscribe(syncDisplay)
      const stopTranslateEnabled = form.subscribe(syncTranslateEnabled)
      const stopWatch = createViewportSizesWatcher(form, () => {
        for (const controllers of navRegistry.values()) controllers.refreshAllViewportSizes()
      })
      return () => { stopDisplay(); stopTranslateEnabled(); stopWatch() }
    }, 'dsh-browser-plus.settings-sync')
  }, () => loadModelOptions())
  const carrier = (globalThis as typeof globalThis & {
    dshDesktop?: { readonly protocolVersion: number; readonly browser?: DesktopBrowserBridge }
  }).dshDesktop
  const desktop = carrier?.protocolVersion === 1 && carrier.browser !== undefined ? carrier.browser : undefined
  const store = createBrowserPlusStore()
  const openTabs = ctx.sidebarRight.openTabs
  // T33: every controller occurrence reads the face and settings live; T34
  // swaps the defaults-only config view for the configForm snapshot.
  const translateDeps: BrowserPlusTranslateDeps = {
    face: translate.gate.face,
    settings: () => resolveTranslateSettings(ctx.locale.getLocale().active, servedConfig()),
  }
  ctx.effect(() => ctx.locale.register(namespace, { zh, en }), 'dsh-browser-plus.copy')
  ctx.effect(() => ctx.sidebarRightTabs.register({ ...browserPlusDefinition(t), keepMounted: desktop !== undefined }), 'dsh-browser-plus.type')
  const installFrames = (scope: Context, factory: (sessionId: string) => BrowserPlusPageFactory): void => {
    scope.effect(() => async () => {
      const pending = [...navRegistry.values()].map(controller => controller.dispose())
      navRegistry.clear()
      await Promise.all(pending)
    }, 'dsh-browser-plus.frames')
    scope.effect(() => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({
      name: 'sidebar.right.pane.tab', key: BROWSER_PLUS_ID, locale: namespace, store,
      inject: (sessionId, actions) => {
        const existing = navRegistry.get(sessionId)
        if (existing !== undefined) {
          existing.rebind(actions as BoundActions<BrowserPlusStore>)
          return existing
        }
        const controller = Object.assign(createBrowserPlusControllers(actions as BoundActions<BrowserPlusStore>, factory(sessionId),
          tabId => openTabs.getSnapshot().some(tab => tab.sessionId === sessionId && tab.tabId === tabId), translateDeps,
          // Delegating wrapper, never the variable itself: controllers created
          // before the settings form ever serves must still see later sizes
          // (stage-4 BL-1 — the same value-capture staleness class as R6b).
          () => servedViewport(), bookmarksFace),
        { navShortcut: (id: string) => navShortcutStore.getSnapshot()[id] })
        navRegistry.set(sessionId, controller)
        return controller
      },
    }, BrowserPlusBody)), 'dsh-browser-plus.body')
  }
  if (desktop === undefined) {
    // No Electron bridge (non-desktop profiles): register the seat without an
    // inject callback; the scaffold body renders the degradation card. The
    // iframe carrier decision is deferred with L-5.
    ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
      name: 'sidebar.right.pane.tab', key: BROWSER_PLUS_ID, locale: namespace, store,
    }, BrowserPlusDegradedBody)), 'dsh-browser-plus.body')
  } else {
    ctx.inject(['workspaces'], (scope) => {
      installFrames(scope, sessionId => options => createElectronPlusPage(options, desktop,
        signal => browserPlusWorkspace(scope.workspaces.list, sessionId, signal, options.isolated === true)))
    })
  }
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab.title', key: BROWSER_PLUS_ID, store,
  }, BrowserPlusTitle)), 'dsh-browser-plus.title')
}
