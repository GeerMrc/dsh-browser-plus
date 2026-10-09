// Save-outcome feedback (T48, official ui-settings-session-log
// upload-preference paradigm): one store shared by the settings rows and the
// shell.overlay toast. A flight publishes busy (rows disable), the settle
// publishes saved/failed with a sequence that remounts the Toast; a Host
// refusal (mutate false) and a transport failure (mutate reject) both count
// as failed, and refused values roll back through the form's recovery read.
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { SettingsPathOpView } from '@deepseek-ai/dsh-api-remotes/client'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import type { BrowserPlusHostConfig } from '../index.ts'

/** Mutation state observed by the rows (busy) and the toast (notice/sequence). */
export interface SaveMutation {
  busy: boolean
  notice: 'saved' | 'failed' | null
  sequence: number
}

/** Await one atomic namespace mutation and publish its outcome. */
export class TranslateSaveNotice {
  /** Observable mutation state; hook binding is the renderer's, never a method reference. */
  readonly state = createSnapshotStore<SaveMutation>({ busy: false, notice: null, sequence: 0 })

  /** @param form - Host settings form for the dsh-browser-plus namespace. */
  constructor(private readonly form: ConfigForm<BrowserPlusHostConfig>) {}

  /**
   * Commit one atomic mutation. A write attempted while busy is dropped —
   * every row is disabled for the flight's duration, so this guard is
   * unreachable from the rendered controls.
   * @param ops - ordered field operations.
   */
  async commit(ops: readonly SettingsPathOpView[]): Promise<void> {
    if (this.state.getSnapshot().busy) return
    this.state.update((state) => { state.busy = true; state.notice = null })
    let accepted = false
    try {
      accepted = await this.form.mutate(ops)
    } catch (_error) {
      // The toast reports the failed write while the form retains accepted state.
    }
    this.state.update((state) => {
      state.busy = false
      state.notice = accepted ? 'saved' : 'failed'
      state.sequence++
    })
  }

  /** Clear the displayed save notice. */
  dismiss(): void {
    this.state.update((state) => { state.notice = null })
  }
}
