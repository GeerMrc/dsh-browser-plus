// Global bookmark store (plan-015 T50): root-scope declaration, action
// semantics (dedupe add, url-keyed remove, clear), and the face shape.
import { afterEach, describe, expect, it } from 'vitest'
import { createBrowserPlusBookmarksStore } from '../../src/client/bookmarks.ts'

// Root-scope persistence rehydrates from localStorage on create() — clear it
// between cases or the first case's items leak into the second.
afterEach(() => { window.localStorage.removeItem('dsh.browser.plus.bookmarks.v1') })

describe('bookmarks store (plan-015 T50)', () => {
  it('add appends with title and addedAt; a duplicate url is a no-op', () => {
    const store = createBrowserPlusBookmarksStore().create()
    store.actions.add('https://a.example/', 'A')
    store.actions.add('https://a.example/', 'A2')
    store.actions.add('https://b.example/', 'B')
    const items: readonly { url: string; title: string; addedAt: number }[] = store.getSnapshot().items
    expect(items.map(item => item.url)).toEqual(['https://a.example/', 'https://b.example/'])
    expect(items[0]!.title).toBe('A')
    expect(items[0]!.addedAt).toBeGreaterThan(0)
  })

  it('remove filters by url; clear empties the list; empty urls are rejected', () => {
    const store = createBrowserPlusBookmarksStore().create()
    store.actions.add('https://a.example/', 'A')
    store.actions.add('', 'empty')
    expect(store.getSnapshot().items.length).toBe(1)
    store.actions.remove('https://a.example/')
    expect(store.getSnapshot().items.length).toBe(0)
    store.actions.add('https://b.example/', 'B')
    store.actions.clear()
    expect(store.getSnapshot().items.length).toBe(0)
  })
})
