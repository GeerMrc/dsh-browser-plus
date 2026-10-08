// Host entry spec (T23): apply accepts a context and Config carries the
// frozen §1 X2-D2 default-value spec (P3 T34 consumes the same fields).
// Volatile fields materialize as live getters inside the host, so defaults are
// asserted on the schema meta — the same surface the official settings service
// reads (packages/settings/settings/src/schema.ts volatileForm/plainSchema).
import { describe, expect, it } from 'vitest'
import * as host from '../src/index.ts'

interface SchemaField { readonly meta: { default?: unknown; volatile?: boolean } }
const translateDict = (host.Config as unknown as {
  dict: { translate: { dict: Record<string, SchemaField> } }
}).dict.translate.dict

describe('host entry (apply.host face, T23 skeleton)', () => {
  it('exports apply that accepts a context (translation service arrives P3)', () => {
    expect(typeof host.apply).toBe('function')
    expect((host.apply as (ctx: unknown) => void)({})).toBeUndefined()
  })

  it('Config declares the four translate fields with the frozen §1 X2-D2 defaults', () => {
    expect(Object.keys(translateDict).sort()).toEqual(['autoTranslateOnLoad', 'enabled', 'mode', 'targetLanguage'])
    expect(translateDict.enabled.meta.default).toBe(true)
    expect(translateDict.autoTranslateOnLoad.meta.default).toBe(false)
    expect(translateDict.mode.meta.default).toBe('fulltext')
    expect(translateDict.targetLanguage.meta.default).toBe('auto')
  })

  it('every field is volatile (user-editable live; profile-patch persisted)', () => {
    for (const field of Object.values(translateDict)) {
      expect(field.meta.volatile, Object.keys(translateDict).join(',')).toBe(true)
    }
  })
})
