// Host half entry, loaded from the Loader row's package main (lib/index.js).
// The Config export is the active settings surface (settings namespace =
// patch row id 'dsh-browser-plus'); apply registers the translation Remote
// service (ADR-0006), which consumes the same translate fields per call.
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type { DshLlmFace } from './translate/providers.ts'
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
    /** Translation source: 'auto' (default, reachability-routed), a free source, 'deepl' (user key), or 'dsh-llm'. */
    provider: string
    /** 'provider/model' composite consumed when the source is 'dsh-llm' (T38). */
    llmModel: string
    /** DeepL API key; plaintext in the profile patch — the settings row warns. */
    deeplKey: string
  }
  web: {
    /** Preferred page language injected into guest pages ('' = follow the DSH locale). */
    language: string
    /** Bookmark display surface: 'menu' (context tree) or 'bar' (address-adjacent). */
    bookmarkDisplay: string
  }
  viewport: {
    /** Mobile-mode constraint width (T40a default 390 = iPhone 12-15 baseline). */
    mobileWidth: number
    /** Mobile-mode height cap (T40a default 844). */
    mobileHeight: number
    /** Pad-mode constraint width (T40a default 820 = iPad Pro/Air 11"). */
    padWidth: number
    /** Pad-mode height cap (T40a default 1180). */
    padHeight: number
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
    llmModel: z.string().default('').volatile(),
    deeplKey: z.string().default('').volatile(),
  }),
  web: z.object({
    language: z.string().default('').volatile(),
    bookmarkDisplay: z.string().default('menu').volatile(),
  }),
  viewport: z.object({
    mobileWidth: z.number().min(240).max(4096).default(390).volatile(),
    mobileHeight: z.number().min(320).max(4096).default(844).volatile(),
    padWidth: z.number().min(480).max(4096).default(820).volatile(),
    padHeight: z.number().min(640).max(4096).default(1180).volatile(),
  }),
})

/**
 * Host apply: register the translation Remote service (self-registering
 * Service base; Gateway claims browserPlusTranslate/* through the SRC binding).
 * The dsh-llm source needs the host llm service — a hand-new'd service gets it
 * via ctx.inject (static inject only resolves for loader-mounted plugins).
 */
export function apply(ctx: Context): void {
  ctx.inject(['llm'], (scope) => {
    new BrowserPlusTranslateService(scope, (scope as Context & { llm: DshLlmFace }).llm)
  })
}
