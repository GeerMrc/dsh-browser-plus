// Client half entry, served at /plugins/dsh-browser-plus/client.js and loaded
// by the DSH browser module loader. The build wraps this module in the
// window.__ModuleLoader__.load factory contract (ADR-003).
// T01 scope: take over the 'browser' tab kind (extension band) with a
// placeholder body/title and register browserPlus.new (ADR-0007 early landing).
import type { Context } from '@deepseek-ai/cordis'
import type { ShortcutCommandId } from '@deepseek-ai/dsh-client-shortcuts/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import { BROWSER_PLUS_ID, browserPlusDefinition } from './definition.ts'
import { BrowserPlusBody } from './view/BrowserPlusBody.tsx'
import { BrowserPlusTitle } from './view/BrowserPlusTitle.tsx'
import { en, zh } from './locales.ts'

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
  ctx.effect(() => ctx.locale.register(namespace, { zh, en }), 'dsh-browser-plus.copy')
  ctx.effect(() => ctx.sidebarRightTabs.register(browserPlusDefinition(t)), 'dsh-browser-plus.type')
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab', key: BROWSER_PLUS_ID, locale: namespace,
  }, BrowserPlusBody)), 'dsh-browser-plus.body')
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab.title', key: BROWSER_PLUS_ID, locale: namespace,
  }, BrowserPlusTitle)), 'dsh-browser-plus.title')
}
