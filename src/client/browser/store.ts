/** Persisted browser tab snapshots shared by the body and title slots. */
import { defineStore, type EngineStoreHandle } from '@deepseek-ai/dsh-client-store'
import type { TabId } from '@deepseek-ai/dsh-client-ui-dockkit'
import type { BrowserPlusTabState } from './persistence.ts'

/** All browser tabs in one Session-scoped store. */
export interface BrowserPlusState {
  byTab: Record<TabId, BrowserPlusTabState>
}

type BrowserPlusActions = {
  replace: (draft: BrowserPlusState, tabId: TabId, state: BrowserPlusTabState) => void
  forget: (draft: BrowserPlusState, tabId: TabId) => void
}

/**
 * Declare the Session-scoped browser persistence store (engine appends the
 * session id to the persisted key; readers tolerate missing fields).
 * @returns a fresh store handle for Slot registration.
 */
export function createBrowserPlusStore(): EngineStoreHandle<BrowserPlusState, BrowserPlusActions> {
  return defineStore({
    init: (): BrowserPlusState => ({ byTab: {} }),
    persist: 'dsh.browser.plus.v1',
    actions: {
      replace: (draft, tabId: TabId, state: BrowserPlusTabState) => { draft.byTab[tabId] = state },
      forget: (draft, tabId: TabId) => {
        const byTab: BrowserPlusState['byTab'] = {}
        for (const [id, state] of Object.entries(draft.byTab) as [TabId, BrowserPlusTabState][]) {
          if (id !== tabId) byTab[id] = state
        }
        draft.byTab = byTab
      },
    },
  })
}

/** Browser store handle shared by body and title registrations. */
export type BrowserPlusStore = ReturnType<typeof createBrowserPlusStore>
