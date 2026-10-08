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
