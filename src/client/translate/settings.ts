/** Live resolution of translation settings (T33/T34): raw config view +
 * active locale in, engine-ready settings out. Defaults mirror the frozen §1
 * X2-D2 values; T34 feeds the real configForm snapshot through the same seam. */
import { defaultTargetLanguage } from '../translate.ts'
import type { BrowserPlusTranslateClientSettings } from '../browser/controller.ts'
import type { TranslateProviderSetting } from '../../translate/providers.ts'

/** Runtime selector set typed against the single source (compile-time drift check). */
const PROVIDER_SETTINGS = ['google-free', 'deepl', 'bing-free', 'dsh-llm', 'auto'] as const satisfies readonly TranslateProviderSetting[]

/** Raw config fields as settings surfaces expose them. */
export interface BrowserPlusTranslateConfigView {
  readonly enabled: boolean
  readonly mode: string
  readonly targetLanguage: string
  readonly provider: string
  readonly deeplKey: string
  readonly llmModel: string
}

/**
 * Resolve engine-ready settings from a config view; every field falls back to
 * its frozen default when the view is absent (pre-T34 wiring, fresh install).
 * @param activeLocale - the currently active DSH locale id.
 * @param config - raw config view, or undefined for pure defaults.
 * @returns the settings slice the translation engine consumes.
 */
export function resolveTranslateSettings(activeLocale: string, config: Partial<BrowserPlusTranslateConfigView> | undefined): BrowserPlusTranslateClientSettings {
  const mode = config?.mode === 'bilingual' ? 'bilingual' : 'fulltext'
  const provider: TranslateProviderSetting = PROVIDER_SETTINGS.includes((config?.provider ?? '') as TranslateProviderSetting)
    ? config?.provider as TranslateProviderSetting
    : 'auto'
  const targetLanguage = config?.targetLanguage ?? 'auto'
  const deeplKey = config?.deeplKey ?? ''
  const llmModel = config?.llmModel ?? ''
  return {
    enabled: config?.enabled ?? true,
    mode,
    provider,
    target: targetLanguage === 'auto' ? defaultTargetLanguage(activeLocale) : targetLanguage,
    ...(provider === 'deepl' && deeplKey !== '' ? { deeplKey } : {}),
    ...(provider === 'dsh-llm' && llmModel !== '' ? { llmModel } : {}),
  }
}
