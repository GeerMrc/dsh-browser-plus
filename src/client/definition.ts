// Static tab type declaration: same kind as the official browser ('browser');
// the takeover force comes from the bundle patch disabling the official row
// (ADR-001), not from a priority band — no priority is set here. Identity id
// doubles as the keyed-seat dispatch key (ADR-005).
import type { ShortcutCommandId } from '@deepseek-ai/dsh-client-shortcuts/client'
import type { TranslateNS } from '@deepseek-ai/dsh-client-locale/client'
import { GuideArtworkBrowser } from '@deepseek-ai/dsh-client-ui-primitives'
import type { SidebarRightTabDefinition } from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type {} from './locales.ts'

/** Browser tab kind we take over. */
export const BROWSER_PLUS_KIND = 'browser'

/** Implementation identity and keyed Slot dispatch key (own id, ADR-005). */
export const BROWSER_PLUS_ID = 'dsh-browser-plus'

/** Build the tab type with locale-live copy. */
export function browserPlusDefinition(t: TranslateNS<'browserPlus'>): SidebarRightTabDefinition {
  return {
    id: BROWSER_PLUS_ID,
    kind: BROWSER_PLUS_KIND,
    multiple: true,
    title: () => t('type.label'),
    guide: [{
      id: 'new', commandId: 'browserPlus.new' as ShortcutCommandId, order: 30, title: () => t('guide.title'),
      description: () => t('guide.description'), icon: GuideArtworkBrowser,
    }],
  }
}
