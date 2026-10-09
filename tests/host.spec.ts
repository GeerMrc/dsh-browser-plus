// Host entry spec: apply registers the translation Remote service (T30) and
// Config carries the frozen §1 X2-D2 default-value spec. Volatile fields
// materialize as live getters inside the host, so defaults are asserted on the
// schema meta — the same surface the official settings service reads
// (packages/settings/settings/src/schema.ts volatileForm/plainSchema).
import { describe, expect, it, vi } from 'vitest'
import * as host from '../src/index.ts'

interface SchemaField { readonly meta: { default?: unknown; volatile?: boolean } }
const translateDict = (host.Config as unknown as {
  dict: { translate: { dict: Record<string, SchemaField> } }
}).dict.translate.dict

describe('host entry (apply.host face)', () => {
  it('apply registers the translation Remote service under the wire namespace once llm is served', () => {
    const provide = vi.fn()
    const injections: Array<[string[], (scope: unknown) => void]> = []
    const ctx = {
      reflect: { provide },
      inject: vi.fn((names: string[], fn: (scope: unknown) => void) => { injections.push([names, fn]) }),
    }
    host.apply(ctx as never)
    // registration waits for the llm service (T38 wiring), then self-registers
    expect(injections).toHaveLength(1)
    expect(injections[0]![0]).toEqual(['llm'])
    expect(typeof injections[0]![1]).toBe('function')
    injections[0]![1]({ reflect: { provide }, llm: { stream: undefined } })
    expect(provide).toHaveBeenCalledTimes(1)
    expect(provide.mock.calls[0]![0]).toBe('browserPlusTranslate')
    expect(typeof provide.mock.calls[0]![1]).toBe('object')
  })

  it('Config declares the seven translate fields with the frozen §1 X2-D2 defaults plus the T34/T38 additions', () => {
    expect(Object.keys(translateDict).sort()).toEqual(['autoTranslateOnLoad', 'deeplKey', 'enabled', 'llmModel', 'mode', 'provider', 'targetLanguage'])
    expect(translateDict.enabled.meta.default).toBe(true)
    expect(translateDict.autoTranslateOnLoad.meta.default).toBe(false)
    expect(translateDict.mode.meta.default).toBe('fulltext')
    expect(translateDict.targetLanguage.meta.default).toBe('auto')
    expect(translateDict.provider.meta.default).toBe('auto')
    expect(translateDict.deeplKey.meta.default).toBe('')
    expect(translateDict.llmModel.meta.default).toBe('')
  })

  it('every field is volatile (user-editable live; profile-patch persisted)', () => {
    for (const field of Object.values(translateDict)) {
      expect(field.meta.volatile, Object.keys(translateDict).join(',')).toBe(true)
    }
  })
})
