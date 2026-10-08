// Client half entry, served at /plugins/dsh-browser-plus/client.js and loaded
// by the DSH browser module loader. The build wraps this module in the
// window.__ModuleLoader__.load factory contract (ADR-003).
// T13.5 scope: assemble the carrier stack behind the scaffold body — bridge
// detection, per-session controllers, store-backed seats, keepMounted.
import type { Context } from '@deepseek-ai/cordis'
import type { BoundActions } from '@deepseek-ai/dsh-client-store'
import type { ShortcutCommandId } from '@deepseek-ai/dsh-client-shortcuts/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import type { DesktopBrowserBridge } from '../types.ts'
import { BROWSER_PLUS_ID, browserPlusDefinition } from './definition.ts'
import { BrowserPlusBody, BrowserPlusDegradedBody } from './view/BrowserPlusBody.tsx'
import { BrowserPlusTitle } from './view/BrowserPlusTitle.tsx'
import { en, zh } from './locales.ts'
import { createBrowserPlusControllers, type BrowserPlusInjected } from './browser/controller.ts'
import type { BrowserPlusPageFactory } from './browser/page.ts'
import { createBrowserPlusStore, type BrowserPlusStore } from './browser/store.ts'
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

/** Register the enhanced Browser type, guide entry, body, title, and shortcut. */
export function apply(ctx: Context): void {
  const namespace = 'browserPlus'
  const t = ctx.locale.bind(namespace)
  ctx.inject(['shortcuts'], (scope) => {
    try {
      scope.effect(() => scope.shortcuts.register({
        id: 'browserPlus.new' as ShortcutCommandId, label: () => t('guide.title'), aliases: ['browser plus', 'new browser tab'],
        defaults: {
          'desktop:macos': { code: 'KeyT', modifiers: ['primary'] },
          'desktop:windows': { code: 'KeyT', modifiers: ['primary'] },
          'desktop:linux': { code: 'KeyT', modifiers: ['primary'] },
        },
        regions: ['page', 'editable', 'terminal'], modals: [],
        resolve: ({ target: element }) => {
          const target = ctx.sidebarRight.commandTarget(element)
          if (target === undefined) return { status: 'blocked', reason: t('shortcut.noSession') }
          return { status: 'handled', run: () => { ctx.sidebarRight.openTabFromTarget('browser', target) } }
        },
      }), 'dsh-browser-plus: shortcut')
    } catch (error) {
      // ADR-0007 fallback: when the official row is (re-)enabled its browser.new
      // owns primary+T and registration throws; degrade to unregistered and let
      // the official command's kind dispatch open our tab (we are in force).
      console.warn(`dsh-browser-plus: browserPlus.new not registered (${String(error)}); relying on browser.new kind dispatch`)
    }
  })
  const carrier = (globalThis as typeof globalThis & {
    dshDesktop?: { readonly protocolVersion: number; readonly browser?: DesktopBrowserBridge }
  }).dshDesktop
  const desktop = carrier?.protocolVersion === 1 && carrier.browser !== undefined ? carrier.browser : undefined
  const store = createBrowserPlusStore()
  const openTabs = ctx.sidebarRight.openTabs
  ctx.effect(() => ctx.locale.register(namespace, { zh, en }), 'dsh-browser-plus.copy')
  ctx.effect(() => ctx.sidebarRightTabs.register({ ...browserPlusDefinition(t), keepMounted: desktop !== undefined }), 'dsh-browser-plus.type')
  const installFrames = (scope: Context, factory: (sessionId: string) => BrowserPlusPageFactory): void => {
    const controllers = new Map<string, BrowserPlusInjected>()
    scope.effect(() => async () => {
      const pending = [...controllers.values()].map(controller => controller.dispose())
      controllers.clear()
      await Promise.all(pending)
    }, 'dsh-browser-plus.frames')
    scope.effect(() => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({
      name: 'sidebar.right.pane.tab', key: BROWSER_PLUS_ID, locale: namespace, store,
      inject: (sessionId, actions) => {
        const existing = controllers.get(sessionId)
        if (existing !== undefined) {
          existing.rebind(actions as BoundActions<BrowserPlusStore>)
          return existing
        }
        const controller = createBrowserPlusControllers(actions as BoundActions<BrowserPlusStore>, factory(sessionId),
          tabId => openTabs.getSnapshot().some(tab => tab.sessionId === sessionId && tab.tabId === tabId))
        controllers.set(sessionId, controller)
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
    name: 'sidebar.right.pane.tab.title', key: BROWSER_PLUS_ID, locale: namespace, store,
  }, BrowserPlusTitle)), 'dsh-browser-plus.title')
}
