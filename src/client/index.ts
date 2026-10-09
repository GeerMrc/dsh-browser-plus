// Client half entry, served at /plugins/dsh-browser-plus/client.js and loaded
// by the DSH browser module loader. The build wraps this module in the
// window.__ModuleLoader__.load factory contract (ADR-003).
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
import { createElectronPlusPage } from './electron/pages.ts'
import { browserPlusWorkspace } from './electron/workspace.ts'

declare module '@deepseek-ai/dsh-client-ui-sidebar-right/client' {
  interface SidebarRightTabParamsMap {
    /** Optional initial Browser URL (identical re-declaration is legal). */
    browser: { readonly url?: string }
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
  // T30: the translation Remote mounts lazily; the gate feeds the P3 engine.
  const translate = createTranslateGate()
  mountBrowserPlusTranslate(ctx, translate.setFace)
  // T33/T34: live settings view — the served form publishes raw config values
  // into the resolver; while unserved it falls back to the frozen defaults.
  let servedConfig: (() => Partial<BrowserPlusTranslateConfigView> | undefined) = () => undefined
  // T38: model options for the dsh-llm row come from the session model catalog
  // (ModelCatalog projection — the fields this loader reads).
  let loadModelOptions: () => Promise<readonly { value: string; label: string }[]> = async () => []
  ctx.inject(['remote'], (scope) => {
    const remote = scope.remote as { session?: { modelCatalog(): Promise<{ groups: readonly { id: string; name: string; models: readonly { id: string; name: string }[] }[] }> } }
    loadModelOptions = async () => {
      const catalog = await remote.session?.modelCatalog()
      return (catalog?.groups ?? []).flatMap(group => group.models.map(model => ({ value: `${group.id}/${model.id}`, label: `${group.name} · ${model.name}` })))
    }
  })
  registerBrowserPlusSettings(ctx, t, form => {
    servedConfig = () => form.getSnapshot().value?.translate
  }, loadModelOptions)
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
          tabId => openTabs.getSnapshot().some(tab => tab.sessionId === sessionId && tab.tabId === tabId), translateDeps),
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
        signal => browserPlusWorkspace(scope.workspaces.list, sessionId, signal)))
    })
  }
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab.title', key: BROWSER_PLUS_ID, store,
  }, BrowserPlusTitle)), 'dsh-browser-plus.title')
}
