/** Bookmark display preference seam (plan-016 T57): an apply-scope snapshot
 * store the settings watcher writes and the body reads via uSES — the body
 * has no settings access, so this mirrors the navShortcut precedent. */
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'

export type BrowserPlusBookmarkDisplay = 'menu' | 'bar'

export const bookmarkDisplayStore = createSnapshotStore<{ display: BrowserPlusBookmarkDisplay }>({ display: 'menu' })
