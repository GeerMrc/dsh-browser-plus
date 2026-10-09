// Default translation target language (T24): follows the DSH locale; the
// translation subsystem consumes this in P3 (T33/T34).
import { describe, expect, it } from 'vitest'
import { defaultTargetLanguage } from '../src/client/translate.ts'

describe('defaultTargetLanguage (T24, official ui-settings-account precedent)', () => {
  it('zh follows to zh-CN; everything else maps to en', () => {
    expect(defaultTargetLanguage('zh')).toBe('zh-CN')
    expect(defaultTargetLanguage('en')).toBe('en')
    expect(defaultTargetLanguage('fr')).toBe('en')
  })
})

// ---- T34: settings resolution (config view + active locale -> engine slice) ----
import { resolveTranslateSettings } from '../src/client/translate/settings.ts'

describe('resolveTranslateSettings (T34 live settings view)', () => {
  it('falls back to every frozen default when the view is absent', () => {
    expect(resolveTranslateSettings('zh', undefined)).toEqual({ enabled: true, mode: 'fulltext', provider: 'auto', target: 'zh-CN' })
    expect(resolveTranslateSettings('fr', undefined).target).toBe('en')
  })

  it('maps a live config view through, resolving auto and gating the key', () => {
    expect(resolveTranslateSettings('zh', { enabled: false, mode: 'bilingual', targetLanguage: 'auto', provider: 'deepl', deeplKey: 'k' }))
      .toEqual({ enabled: false, mode: 'bilingual', provider: 'deepl', deeplKey: 'k', target: 'zh-CN' })
    expect(resolveTranslateSettings('en', { enabled: true, mode: 'odd', targetLanguage: 'ja', provider: 'odd', deeplKey: '' }))
      .toEqual({ enabled: true, mode: 'fulltext', provider: 'auto', target: 'ja' })
    // deepl without a key keeps google-free semantics for the key field (host refuses empty keys)
    expect(resolveTranslateSettings('zh', { mode: 'fulltext', targetLanguage: 'auto', provider: 'deepl', deeplKey: '' }).deeplKey).toBeUndefined()
  })
})

// ---- T37: provider whitelist (auto becomes the fallback default) ----
describe('resolveTranslateSettings provider whitelist (T37)', () => {
  it('passes the free sources and auto through unchanged; anything else falls back to auto', () => {
    for (const provider of ['google-free', 'deepl', 'bing-free', 'auto'] as const) {
      expect(resolveTranslateSettings('en', { enabled: true, mode: 'fulltext', targetLanguage: 'auto', provider, deeplKey: '' }).provider).toBe(provider)
    }
    expect(resolveTranslateSettings('en', { enabled: true, mode: 'fulltext', targetLanguage: 'auto', provider: 'nonsense', deeplKey: '' }).provider).toBe('auto')
  })

  it('carries llmModel only for the dsh-llm provider (T38)', () => {
    expect(resolveTranslateSettings('en', { enabled: true, mode: 'fulltext', targetLanguage: 'auto', provider: 'dsh-llm', deeplKey: '', llmModel: 'deepseek-official/deepseek-chat' }))
      .toMatchObject({ provider: 'dsh-llm', llmModel: 'deepseek-official/deepseek-chat' })
    expect(resolveTranslateSettings('en', { enabled: true, mode: 'fulltext', targetLanguage: 'auto', provider: 'google-free', deeplKey: '', llmModel: 'x/y' }).llmModel).toBeUndefined()
    expect(resolveTranslateSettings('en', { enabled: true, mode: 'fulltext', targetLanguage: 'auto', provider: 'dsh-llm', deeplKey: '', llmModel: '' }).llmModel).toBeUndefined()
  })
})
