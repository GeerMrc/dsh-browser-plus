/** Global bookmark TREE store (plan-016 T56): id-addressed nodes with folders,
 * notes, cascade delete, and a cycle-guarded move. Root-scope persisted v2
 * key; the v1 flat list migrates idempotently at init time (v1 key retained;
 * a forced v2 write right after migration survives early exits — the engine
 * persists only on the first setState). Rehydrated JSON is untrusted durable
 * data: shape-invalid trees fall back to empty. Delivered LIVE through the
 * inject face (the BL-1 value-capture class). */
import { defineStore, type EngineStoreHandle } from '@deepseek-ai/dsh-client-store'

/** One tree node: a bookmark leaf or a folder with children. */
export interface BrowserPlusBookmarkNode {
  readonly id: string
  readonly kind: 'folder' | 'bookmark'
  readonly title: string
  readonly url?: string
  readonly note?: string
  readonly children?: readonly BrowserPlusBookmarkNode[]
}

/** Root-scope tree state. */
export interface BrowserPlusBookmarksState {
  root: BrowserPlusBookmarkNode
}

type BrowserPlusBookmarksActions = {
  addBookmark: (draft: BrowserPlusBookmarksState, parentId: string, url: string, title: string, note?: string) => void
  createFolder: (draft: BrowserPlusBookmarksState, parentId: string, title: string) => void
  renameNode: (draft: BrowserPlusBookmarksState, id: string, title: string) => void
  setNote: (draft: BrowserPlusBookmarksState, id: string, note: string) => void
  removeNode: (draft: BrowserPlusBookmarksState, id: string) => void
  moveNode: (draft: BrowserPlusBookmarksState, id: string, parentId: string) => void
  clearAll: (draft: BrowserPlusBookmarksState) => void
}

const V1_KEY = 'dsh.browser.plus.bookmarks.v1'
const V2_KEY = 'dsh.browser.plus.bookmarks.v2'
const ROOT_ID = 'root'

const freshId = (): string => `bm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`

/** Recursive shape validation for untrusted durable JSON (invalid → undefined).
 * Accepts both the engine's {state: tree} persistence wrapper and a bare tree. */
export function sanitizeTree(value: unknown): BrowserPlusBookmarksState | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const candidate = (value as { state?: unknown }).state ?? value
  if (candidate === null || typeof candidate !== 'object') return undefined
  const node = validNode((candidate as { root?: unknown }).root)
  if (node === undefined || node.kind !== 'folder') return undefined
  return candidate as BrowserPlusBookmarksState
}
function validNode(value: unknown): { kind: string } | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const node = value as Record<string, unknown>
  if (node.kind !== 'folder' && node.kind !== 'bookmark') return undefined
  if (typeof node.title !== 'string') return undefined
  if (node.url !== undefined && typeof node.url !== 'string') return undefined
  if (node.note !== undefined && typeof node.note !== 'string') return undefined
  if (node.children !== undefined) {
    if (!Array.isArray(node.children)) return undefined
    for (const child of node.children) if (validNode(child) === undefined) return undefined
  }
  return node as { kind: string }
}

/** v1 flat items → root-level bookmark leaves (idempotent, non-destructive). */
function migrateV1(): BrowserPlusBookmarksState | undefined {
  const raw = window.localStorage.getItem(V1_KEY)
  if (raw === null) return undefined
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object') return undefined
    const items = (parsed as { state?: { items?: unknown } }).state?.items
    if (!Array.isArray(items)) return undefined
    const children = items.filter((item): item is { url: string; title?: string } =>
      typeof item === 'object' && item !== null && typeof (item as { url?: unknown }).url === 'string')
      .map(item => ({ id: freshId(), kind: 'bookmark' as const, title: item.title ?? item.url, url: item.url }))
    return { root: { id: ROOT_ID, kind: 'folder', title: '', children } }
  } catch (_error) {
    return undefined // malformed v1: start empty, keep the key
  }
}

/** Find a node (and its parent) by id; undefined when absent. */
export function findNode(state: BrowserPlusBookmarksState, id: string): { parent: BrowserPlusBookmarkNode; node: BrowserPlusBookmarkNode } | undefined {
  const walk = (parent: BrowserPlusBookmarkNode): { parent: BrowserPlusBookmarkNode; node: BrowserPlusBookmarkNode } | undefined => {
    for (const child of parent.children ?? []) {
      if (child.id === id) return { parent, node: child }
      const deep = walk(child)
      if (deep !== undefined) return deep
    }
    return undefined
  }
  return id === ROOT_ID ? undefined : walk(state.root)
}

/** Recursive url search (star state + tree-wide dedupe). */
export function containsUrl(state: BrowserPlusBookmarksState, url: string): boolean {
  const walk = (node: BrowserPlusBookmarkNode): boolean => (node.url === url) || (node.children ?? []).some(walk)
  return walk(state.root)
}

/** Is `candidate` the node itself or one of its descendants (move cycle guard)? */
export function isSelfOrDescendant(candidate: BrowserPlusBookmarkNode, id: string): boolean {
  if (candidate.id === id) return true
  return (candidate.children ?? []).some(child => isSelfOrDescendant(child, id))
}

/** Immutable tree rewrite helpers. */
function mapChildren(node: BrowserPlusBookmarkNode, fn: (children: readonly BrowserPlusBookmarkNode[]) => readonly BrowserPlusBookmarkNode[]): BrowserPlusBookmarkNode {
  return { ...node, children: fn(node.children ?? []) }
}
function updateDeep(node: BrowserPlusBookmarkNode, id: string, fn: (child: BrowserPlusBookmarkNode) => BrowserPlusBookmarkNode): BrowserPlusBookmarkNode {
  return mapChildren(node, children => children.map(child => child.id === id ? fn(child) : updateDeep(child, id, fn)))
}
function removeFromDeep(node: BrowserPlusBookmarkNode, id: string): BrowserPlusBookmarkNode {
  return mapChildren(node, children => children.filter(child => child.id !== id).map(child => removeFromDeep(child, id)))
}
function appendDeep(node: BrowserPlusBookmarkNode, parentId: string, entry: BrowserPlusBookmarkNode): BrowserPlusBookmarkNode {
  return mapChildren(node, children => children.map(child => child.id === parentId
    ? { ...child, children: [...(child.children ?? []), entry] }
    : appendDeep(child, parentId, entry)))
}

function readPersistedV2(): unknown {
  const raw = window.localStorage.getItem(V2_KEY)
  if (raw === null) return undefined
  try {
    return JSON.parse(raw)
  } catch (_error) {
    return undefined // corrupted v2: fall through to migration/empty
  }
}

/**
 * Declare the GLOBAL bookmark tree store (root-scope, cross-session).
 * @returns a fresh store handle for apply-scope instantiation.
 */
export function createBrowserPlusBookmarksStore(): EngineStoreHandle<BrowserPlusBookmarksState, BrowserPlusBookmarksActions> {
  return defineStore({
    init: (): BrowserPlusBookmarksState => {
      const persisted = sanitizeTree(readPersistedV2())
      if (persisted !== undefined) return persisted
      const migrated = migrateV1()
      if (migrated !== undefined) {
        // Force the v2 write HERE: a no-op action never triggers the engine's
        // setState (immer returns the same reference), so an early exit would
        // lose the migration; persist the tree directly before anything else.
        window.localStorage.setItem(V2_KEY, JSON.stringify(migrated))
        return migrated
      }
      return { root: { id: ROOT_ID, kind: 'folder', title: '', children: [] } }
    },
    persist: V2_KEY,
    actions: {
      addBookmark: (draft, parentId, url, title, note) => {
        if (url === '' || containsUrl(draft, url)) return
        const entry: BrowserPlusBookmarkNode = { id: freshId(), kind: 'bookmark', title, url, ...(note === undefined || note === '' ? {} : { note }) }
        draft.root = parentId === ROOT_ID
          ? mapChildren(draft.root, children => [...children, entry])
          : appendDeep(draft.root, parentId, entry)
      },
      createFolder: (draft, parentId, title) => {
        if (title === '') return
        const entry: BrowserPlusBookmarkNode = { id: freshId(), kind: 'folder', title, children: [] }
        draft.root = parentId === ROOT_ID
          ? mapChildren(draft.root, children => [...children, entry])
          : appendDeep(draft.root, parentId, entry)
      },
      renameNode: (draft, id, title) => {
        if (title === '') return
        draft.root = updateDeep(draft.root, id, child => ({ ...child, title }))
      },
      setNote: (draft, id, note) => {
        draft.root = updateDeep(draft.root, id, child => ({ ...child, note: note === '' ? undefined : note }))
      },
      removeNode: (draft, id) => {
        if (id === ROOT_ID) return
        draft.root = removeFromDeep(draft.root, id)
      },
      clearAll: (draft) => { draft.root = { id: ROOT_ID, kind: 'folder', title: '', children: [] } },
      moveNode: (draft, id, parentId) => {
        const found = findNode(draft, id)
        if (found === undefined) return
        if (parentId !== ROOT_ID && isSelfOrDescendant(found.node, parentId)) return
        if (parentId === found.parent.id) return
        const target = findNode(draft, parentId)
        if (parentId !== ROOT_ID && (target === undefined || target.node.kind !== 'folder')) return
        const moving = found.node
        draft.root = removeFromDeep(draft.root, id)
        draft.root = parentId === ROOT_ID
          ? mapChildren(draft.root, children => [...children, moving])
          : appendDeep(draft.root, parentId, moving)
      },
    },
  })
}

/** Bookmark tree store handle type shared by apply wiring and specs. */
export type BrowserPlusBookmarksStore = ReturnType<typeof createBrowserPlusBookmarksStore>

/** The live instance face delivered through the inject seam (uSES-compatible). */
export interface BrowserPlusBookmarksFace {
  getSnapshot(): BrowserPlusBookmarksState
  subscribe(listener: () => void): () => void
  addBookmark(parentId: string, url: string, title: string, note?: string): void
  createFolder(parentId: string, title: string): void
  renameNode(id: string, title: string): void
  setNote(id: string, note: string): void
  removeNode(id: string): void
  moveNode(id: string, parentId: string): void
  clearAll(): void
}

/** Flatten every folder to a path-prefixed picker row (star save-to picker). */
export function flattenFolders(state: BrowserPlusBookmarksState): readonly { id: string; label: string }[] {
  const rows: { id: string; label: string }[] = []
  const walk = (node: BrowserPlusBookmarkNode, path: string): void => {
    for (const child of node.children ?? []) {
      if (child.kind === 'folder') {
        const label = path === '' ? child.title : `${path} / ${child.title}`
        rows.push({ id: child.id, label })
        walk(child, label)
      }
    }
  }
  walk(state.root, '')
  return rows
}

/** Flatten the tree to path-prefixed leaf rows (the Menu primitive renders one submenu level). */
/** Folder path from the root (exclusive) to the node's owning folder chain,
 * ' / '-joined; '' for root-level nodes or unknown ids. */
export function bookmarkPathOf(state: BrowserPlusBookmarksState, id: string): string {
  const walk = (node: BrowserPlusBookmarkNode, titles: readonly string[]): string | undefined => {
    for (const child of node.children ?? []) {
      if (child.id === id) return titles.join(' / ')
      if (child.kind === 'folder') {
        const found = walk(child, [...titles, child.title])
        if (found !== undefined) return found
      }
    }
    return undefined
  }
  return walk(state.root, []) ?? ''
}

export function flattenBookmarks(state: BrowserPlusBookmarksState): readonly { id: string; label: string; url: string }[] {
  const rows: { id: string; label: string; url: string }[] = []
  const walk = (node: BrowserPlusBookmarkNode, path: string): void => {
    for (const child of node.children ?? []) {
      if (child.kind === 'bookmark' && child.url !== undefined) {
        rows.push({ id: child.id, label: path === '' ? `${child.title} — ${child.url}` : `${path} / ${child.title} — ${child.url}`, url: child.url })
      } else if (child.kind === 'folder') {
        walk(child, path === '' ? child.title : `${path} / ${child.title}`)
      }
    }
  }
  walk(state.root, '')
  return rows
}
