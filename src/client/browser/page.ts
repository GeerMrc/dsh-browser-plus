/** Composition of one navigation provider and its presentation. */

/** Physical attachment of the carrier into a committed content container. */
export interface BrowserPlusPresentation {
  /** @param viewportId - mounted content container id. @returns ends physical attachment without closing the tab. */
  mount(viewportId: string): () => void
}

import type { BrowserPlusFrame } from './frame.ts'
import type { BrowserPlusHostPoint } from './menu.ts'
import type { BrowserPlusTabState } from './persistence.ts'

/** Provider construction inputs; persistence does not enter the live navigation interface. */
export interface BrowserPlusPageOptions {
  readonly initial: BrowserPlusTabState | undefined
  readonly persist: (state: BrowserPlusTabState) => void
  readonly openRequested: (url: string) => void
  /** @param point - right-click position already translated to host coordinates. */
  readonly contextMenu: (point: BrowserPlusHostPoint) => void
  /** Agent-profile flag (T53): routes this occurrence to an isolated partition. */
  readonly isolated?: boolean
}

/** The owning controller disposes frame; UI mounts only presentation. */
export interface BrowserPlusPage {
  readonly frame: BrowserPlusFrame
  readonly presentation: BrowserPlusPresentation
}

/** Construct an idle provider without attaching DOM; saved navigation waits for an explicit frame command. */
export type BrowserPlusPageFactory = (options: BrowserPlusPageOptions) => BrowserPlusPage
