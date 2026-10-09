// Host half entry, loaded from the Loader row's package main (lib/index.js).
// The Config export is the active settings surface (settings namespace =
// patch row id 'dsh-browser-plus'); apply registers the translation Remote
// service (ADR-0006), which consumes the same translate fields per call.
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { BrowserPlusTranslateService } from './translate/service.ts'

/** User-editable host settings for dsh-browser-plus. */
export interface BrowserPlusHostConfig {
  translate: {
    enabled: boolean
    autoTranslateOnLoad: boolean
    /** Translation layout: 'fulltext' (default) or 'bilingual'; the P3 selector constrains values. */
    mode: string
    /** 'auto' follows the DSH locale (zh -> zh-CN, else en); otherwise a BCP 47 target. */
    targetLanguage: string
    /** Translation source: 'auto' (default, reachability-routed), a free source, or 'deepl' (user key). */
    provider: string
    /** DeepL API key; plaintext in the profile patch — the settings row warns. */
    deeplKey: string
  }
}

/** Defaults are the frozen §1 X2-D2 spec values plus the T34 provider/key
 * additions; volatile keeps every field user-editable (live edits persist to
 * the profile patch). The schema type is inferred (volatile flags reshape the
 * output type; official volatile configs annotate the same way, e.g.
 * speech-to-text). */
export const Config = z.object({
  translate: z.object({
    enabled: z.boolean().default(true).volatile(),
    autoTranslateOnLoad: z.boolean().default(false).volatile(),
    mode: z.string().default('fulltext').volatile(),
    targetLanguage: z.string().default('auto').volatile(),
    provider: z.string().default('auto').volatile(),
    deeplKey: z.string().default('').volatile(),
  }),
})

/** Host apply: register the translation Remote service (self-registering
 * Service base; Gateway claims browserPlusTranslate/* through the SRC binding). */
export function apply(ctx: Context): void {
  new BrowserPlusTranslateService(ctx)
}
