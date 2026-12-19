/** Host half entry, loaded from the Loader row's package main (lib/index.js).
 * The Config export is the active settings surface (settings namespace =
 * patch row id 'dsh-browser-plus'); apply registers the translation Remote
 * service (ADR-0006), which consumes the same translate fields per call. */
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { DEFAULT_TRANSLATE_TUNING, type BrowserPlusTranslateTuning, type DshLlmFace } from './translate/providers.ts'
import { BrowserPlusTranslateService } from './translate/service.ts'

/** Plugin self-identification for the function-form export (contract §1). */
export const name = 'dsh-browser-plus'

/** User-editable host settings for dsh-browser-plus. */
export interface BrowserPlusHostConfig {
  translate: {
    enabled: boolean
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
  tuning: BrowserPlusTranslateTuning
}

/** Defaults are the frozen §1 X2-D2 spec values plus the T34 provider/key
 * additions; volatile keeps every field user-editable (live edits persist to
 * the profile patch). The schema type is inferred (volatile flags reshape the
 * output type; official volatile configs annotate the same way, e.g.
 * speech-to-text). */
export const Config = z.object({
  translate: z.object({
    enabled: z.boolean().default(true).volatile(),
    mode: z.string().default('fulltext').volatile(),
    targetLanguage: z.string().default('auto').volatile(),
    provider: z.string().default('auto').volatile(),
    llmModel: z.string().default('').volatile(),
    deeplKey: z.string().default('').volatile(),
  }),
  web: z.object({
    bookmarkDisplay: z.string().default('menu').volatile(),
  }),
  viewport: z.object({
    mobileWidth: z.number().min(240).max(4096).default(390).volatile(),
    mobileHeight: z.number().min(320).max(4096).default(844).volatile(),
    padWidth: z.number().min(480).max(4096).default(820).volatile(),
    padHeight: z.number().min(640).max(4096).default(1180).volatile(),
  }),
  tuning: z.object({
    probeTimeoutMs: z.number().min(250).max(30000).default(DEFAULT_TRANSLATE_TUNING.probeTimeoutMs).volatile(),
    probeCacheMs: z.number().min(0).max(3600000).default(DEFAULT_TRANSLATE_TUNING.probeCacheMs).volatile(),
    googleConcurrency: z.number().min(1).max(16).default(DEFAULT_TRANSLATE_TUNING.googleConcurrency).volatile(),
    edgeConcurrency: z.number().min(1).max(16).default(DEFAULT_TRANSLATE_TUNING.edgeConcurrency).volatile(),
    llmConcurrency: z.number().min(1).max(16).default(DEFAULT_TRANSLATE_TUNING.llmConcurrency).volatile(),
  }),
})

/**
 * Read one tuning knob from the Config object, tolerating both runtime shapes
 * a volatile field may present (the get-ref protocol) and plain numbers
 * (pre-resolution test fakes); absent keys fall back to the shared defaults.
 */
const tuningNumber = (value: unknown, fallback: number): number => {
  if (typeof value === 'number') return value
  if (value !== null && typeof value === 'object' && typeof (value as { get?: unknown }).get === 'function') {
    return (value as { get(): number }).get()
  }
  return fallback
}

/**
 * Host apply: register the translation Remote service (self-registering
 * Service base; Gateway claims browserPlusTranslate/* through the SRC binding).
 * The dsh-llm source needs the host llm service — a hand-new'd service gets it
 * via ctx.inject (static inject only resolves for loader-mounted plugins).
 * Reachability tuning is read from Config here (takeover B5); a plugin reload
 * re-reads edited values.
 */
export function apply(ctx: Context, config: Partial<BrowserPlusHostConfig> = {}): void {
  const rawTuning = (config as { tuning?: Record<string, unknown> }).tuning
  const tuning: BrowserPlusTranslateTuning = {
    probeTimeoutMs: tuningNumber(rawTuning?.probeTimeoutMs, DEFAULT_TRANSLATE_TUNING.probeTimeoutMs),
    probeCacheMs: tuningNumber(rawTuning?.probeCacheMs, DEFAULT_TRANSLATE_TUNING.probeCacheMs),
    googleConcurrency: tuningNumber(rawTuning?.googleConcurrency, DEFAULT_TRANSLATE_TUNING.googleConcurrency),
    edgeConcurrency: tuningNumber(rawTuning?.edgeConcurrency, DEFAULT_TRANSLATE_TUNING.edgeConcurrency),
    llmConcurrency: tuningNumber(rawTuning?.llmConcurrency, DEFAULT_TRANSLATE_TUNING.llmConcurrency),
  }
  ctx.inject(['llm'], (scope) => {
    new BrowserPlusTranslateService(scope, (scope as Context & { llm: DshLlmFace }).llm, tuning)
  })
}
