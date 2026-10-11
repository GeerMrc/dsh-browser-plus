/** Translate-enabled preference seam (plan-017 T59): an apply-scope snapshot
 * store the settings watcher writes and the body reads via uSES — the body
 * has no settings access; mirrors the bookmarkDisplay/navShortcut precedent. */
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'

export const translateEnabledStore = createSnapshotStore<{ enabled: boolean }>({ enabled: true })
