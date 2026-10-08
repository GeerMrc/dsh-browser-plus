// Placeholder tab title for the T01 takeover spike; the real title (page title
// sync) lands in P1 (T14).
import type { ReactNode } from 'react'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'

/** Title props assembled by the Sidebar title seat. */
export type BrowserPlusTitleProps = PropsRuntime<'sidebar.right.pane.tab.title'> & PropsLocale<'browserPlus'>

/** Render the localized placeholder title. */
export function BrowserPlusTitle({ t }: BrowserPlusTitleProps): ReactNode {
  return <span>{t('title.placeholder')}</span>
}
