// Live tab title: globe icon + the saved/current target title, tab title as
// fallback (official BrowserTitle parity; no locale share — L-6 cleared).
import type { ReactNode } from 'react'
import { IconGlobeOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsRuntime, PropsStore } from '@deepseek-ai/dsh-client-ui-slots'
import { currentBrowserPlusTarget } from '../browser/persistence.ts'
import type { BrowserPlusStore } from '../browser/store.ts'
import { browserPlusClasses as css, injectBrowserPlusStyles } from './styles.ts'

/** Title props assembled by the Sidebar title seat. */
export type BrowserPlusTitleProps = PropsRuntime<'sidebar.right.pane.tab.title'> & PropsStore<BrowserPlusStore>

/** Browser icon and the current target title (tab title fallback). */
export function BrowserPlusTitle({ useTabInfo, useStore }: BrowserPlusTitleProps): ReactNode {
  injectBrowserPlusStyles()
  const { tab } = useTabInfo()
  const entry = useStore(state => currentBrowserPlusTarget(state.byTab[tab.id]))
  const isolated = useStore(state => state.byTab[tab.id]?.isolated === true)
  return <><IconGlobeOutlineRegular className={css.titleIcon} />{entry?.title ?? tab.title}
    {isolated && <span className={css.titleBadge} title="isolated agent profile">{/* Agent isolation marker (T53) */}ⓐ</span>}</>
}
