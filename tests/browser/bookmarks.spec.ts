// Global bookmark TREE store (plan-016 T56): node actions, migration,
// cycle guard, shape validation, flattening.
import { afterEach, describe, expect, it } from 'vitest'
import { createBrowserPlusBookmarksStore, flattenBookmarks, sanitizeTree } from '../../src/client/bookmarks.ts'

// Root-scope persistence rehydrates from localStorage on create() — clear
// BOTH keys between cases (v2 leak AND v1 migration trigger).
afterEach(() => {
  window.localStorage.removeItem('dsh.browser.plus.bookmarks.v1')
  window.localStorage.removeItem('dsh.browser.plus.bookmarks.v2')
})

const seed = (store: ReturnType<ReturnType<typeof createBrowserPlusBookmarksStore>['create']>): string => {
  store.actions.createFolder('root', 'Work')
  const state = store.getSnapshot()
  const work = state.root.children?.find(child => child.kind === 'folder')
  return work?.id ?? 'root'
}

describe('bookmarks tree store (plan-016 T56)', () => {
  it('folders nest; add/rename/note/remove work by id; remove cascades', () => {
    const store = createBrowserPlusBookmarksStore().create()
    const workId = seed(store)
    store.actions.addBookmark(workId, 'https://a.example/', 'A', 'note one')
    store.actions.addBookmark('root', 'https://b.example/', 'B')
    let root = store.getSnapshot().root
    expect(root.children).toHaveLength(2) // folder + B
    const a = flattenBookmarks(store.getSnapshot()).find(row => row.url === 'https://a.example/')
    expect(a?.label).toContain('Work / A — https://a.example/')
    const aId = a?.id as string
    store.actions.renameNode(aId, 'A2')
    store.actions.setNote(aId, 'note two')
    const found = flattenBookmarks(store.getSnapshot())
    expect(found.find(row => row.id === aId)?.label).toContain('A2')
    store.actions.removeNode(workId) // cascade
    root = store.getSnapshot().root
    expect(root.children?.every(child => child.id !== workId)).toBe(true)
    expect(flattenBookmarks(store.getSnapshot()).map(row => row.url)).toEqual(['https://b.example/'])
  })

  it('tree-wide url dedupe; move obeys the cycle guard; move to root works', () => {
    const store = createBrowserPlusBookmarksStore().create()
    const workId = seed(store)
    store.actions.addBookmark(workId, 'https://a.example/', 'A')
    store.actions.addBookmark('root', 'https://a.example/', 'dup') // deduped tree-wide
    expect(flattenBookmarks(store.getSnapshot())).toHaveLength(1)
    store.actions.moveNode(flattenBookmarks(store.getSnapshot())[0]!.id, 'root')
    expect(store.getSnapshot().root.children?.some(child => child.url === 'https://a.example/')).toBe(true)
    const subId = (store.actions.createFolder(workId, 'Sub'), store.getSnapshot().root.children?.find(c => c.id === workId)?.children?.[0]?.id) as string
    store.actions.moveNode(workId, subId) // moving a folder into its own child: rejected
    expect(store.getSnapshot().root.children?.some(c => c.id === workId)).toBe(true)
    expect(store.getSnapshot().root.children?.find(c => c.id === workId)?.children?.[0]?.id).toBe(subId)
  })

  it('v1 flat items migrate at init, force the v2 write immediately, and retain the v1 key', () => {
    window.localStorage.setItem('dsh.browser.plus.bookmarks.v1', JSON.stringify({ state: { items: [{ url: 'https://x.example/', title: 'X', addedAt: 1 }] } }))
    const store = createBrowserPlusBookmarksStore().create()
    const rows = flattenBookmarks(store.getSnapshot())
    expect(rows.map(row => row.url)).toEqual(['https://x.example/'])
    expect(window.localStorage.getItem('dsh.browser.plus.bookmarks.v1')).not.toBeNull() // retained
    expect(window.localStorage.getItem('dsh.browser.plus.bookmarks.v2')).not.toBeNull() // F2: written at migration, before any action
  })

  it('corrupted v2 falls back to migration; malformed v1 starts empty; sanitizeTree rejects bad shapes', () => {
    window.localStorage.setItem('dsh.browser.plus.bookmarks.v2', '{not json')
    window.localStorage.setItem('dsh.browser.plus.bookmarks.v1', JSON.stringify({ state: { items: [{ url: 'https://y.example/', title: 'Y' }] } }))
    const store = createBrowserPlusBookmarksStore().create()
    expect(flattenBookmarks(store.getSnapshot()).map(row => row.url)).toEqual(['https://y.example/'])
    expect(sanitizeTree({ root: { kind: 'bookmark' } })).toBeUndefined()
    expect(sanitizeTree(null)).toBeUndefined()
    // F5: recursive — a non-array children or an invalid grandchild rejects the whole tree
    expect(sanitizeTree({ root: { id: 'root', kind: 'folder', title: '', children: 'nope' } })).toBeUndefined()
    expect(sanitizeTree({ root: { id: 'root', kind: 'folder', title: '', children: [{ id: 'a', kind: 'bookmark', title: 'A', url: 'u' }, { id: 'b', kind: 'nope', title: 'B' }] } })).toBeUndefined()
  })
})
