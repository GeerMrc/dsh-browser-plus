/** Global bookmark store (plan-015 T50, Min-browser flat model): one
 * root-scope persisted list shared by every session — the store seat is
 * single-per-registration and session-scoped by the slot's own spec, so this
 * handle is instantiated plugin-wide at apply scope (the navShortcutStore
 * precedent) and delivered LIVE through the inject face (a captured snapshot
 * would go stale across tabs — the BL-1 value-capture class). */
import { defineStore, type EngineStoreHandle } from '@deepseek-ai/dsh-client-store'

/** One bookmarked page (flat list; tags/folders are a later extension). */
export interface BrowserPlusBookmark {
  readonly url: string
  readonly title: string
  readonly addedAt: number
}

/** Root-scope bookmark state (items mutable for action drafts; the engine
 * freezes published snapshots in dev). */
export interface BrowserPlusBookmarksState {
  items: readonly BrowserPlusBookmark[]
}

type BrowserPlusBookmarksActions = {
  add: (draft: BrowserPlusBookmarksState, url: string, title: string) => void
  remove: (draft: BrowserPlusBookmarksState, url: string) => void
  clear: (draft: BrowserPlusBookmarksState) => void
}

/**
 * Declare the GLOBAL bookmark persistence store. Created WITHOUT a scope key
 * at apply scope, it persists under the bare localStorage key (cross-session,
 * survives restarts) — distinct from the session-scoped browser store.
 * @returns a fresh store handle for apply-scope instantiation.
 */
export function createBrowserPlusBookmarksStore(): EngineStoreHandle<BrowserPlusBookmarksState, BrowserPlusBookmarksActions> {
  return defineStore({
    init: (): BrowserPlusBookmarksState => ({ items: [] }),
    persist: 'dsh.browser.plus.bookmarks.v1',
    actions: {
      add: (draft, url, title) => {
        if (url === '') return
        if (draft.items.some(item => item.url === url)) return
        draft.items = [...draft.items, { url, title, addedAt: Date.now() }]
      },
      remove: (draft, url) => {
        draft.items = draft.items.filter(item => item.url !== url)
      },
      clear: (draft) => { draft.items = [] },
    },
  })
}

/** Bookmark store handle type shared by apply wiring and specs. */
export type BrowserPlusBookmarksStore = ReturnType<typeof createBrowserPlusBookmarksStore>

/** The live instance face delivered through the inject seam (uSES-compatible). */
export interface BrowserPlusBookmarksFace {
  getSnapshot(): BrowserPlusBookmarksState
  subscribe(listener: () => void): () => void
  add(url: string, title: string): void
  remove(url: string): void
  clear(): void
}
