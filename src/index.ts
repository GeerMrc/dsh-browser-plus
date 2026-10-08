// Host half entry, loaded from the Loader row's package main (lib/index.js).
// T23 skeleton: the Config export is the active surface (settings namespace =
// patch row id 'dsh-browser-plus'); the translation service (TypertRemoteService)
// lands in P3 (ADR-006) and consumes these same fields (T34).
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'

/** User-editable host settings for dsh-browser-plus. */
export interface BrowserPlusHostConfig {
  translate: {
    enabled: boolean
    autoTranslateOnLoad: boolean
    /** Translation layout: 'fulltext' (default) or 'bilingual'; the P3 selector constrains values. */
    mode: string
    /** 'auto' follows the DSH locale (zh -> zh-CN, else en); otherwise a BCP 47 target. */
    targetLanguage: string
  }
}

/** Defaults are the frozen §1 X2-D2 spec values; volatile keeps every field
 * user-editable (live edits persist to the profile patch). The schema type is
 * inferred (volatile flags reshape the output type; official volatile configs
 * annotate the same way, e.g. speech-to-text). */
export const Config = z.object({
  translate: z.object({
    enabled: z.boolean().default(true).volatile(),
    autoTranslateOnLoad: z.boolean().default(false).volatile(),
    mode: z.string().default('fulltext').volatile(),
    targetLanguage: z.string().default('auto').volatile(),
  }),
})

/** Host apply: the Config export carries the settings surface; services arrive P3. */
export function apply(_ctx: Context): void {}
