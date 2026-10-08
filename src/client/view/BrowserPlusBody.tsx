// Placeholder tab body for the T01 takeover spike: proves our seat registration
// renders in force. The real toolbar and webview carrier land in P1 (T12-T14).
import type { ReactNode } from 'react'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'

/** Body props assembled by the tab seat (runtime + locale-injected t). */
export type BrowserPlusBodyProps = PropsRuntime<'sidebar.right.pane.tab'> & PropsLocale<'browserPlus'>

/** Render the takeover placeholder. */
export function BrowserPlusBody({ t }: BrowserPlusBodyProps): ReactNode {
  return <div style={{ padding: 24 }}>{t('body.placeholder')}</div>
}
