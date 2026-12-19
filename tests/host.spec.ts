// Host entry spec: apply registers the translation Remote service (T30) and
// Config carries the frozen §1 X2-D2 default-value spec. Volatile fields
// materialize as live getters inside the host, so defaults are asserted on the
// schema meta — the same surface the official settings service reads
// (packages/settings/settings/src/schema.ts volatileForm/plainSchema).
import { describe, expect, it, vi } from 'vitest'
import * as host from '../src/index.ts'

interface SchemaField { readonly meta: { default?: unknown; volatile?: boolean } }
interface ViewportSchemaField { readonly meta: { default?: unknown; min?: number; max?: number; volatile?: boolean } }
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

  it('Config declares the six translate fields with the frozen §1 X2-D2 defaults plus the T34/T38 additions (autoTranslateOnLoad removed, takeover 2026-12-20 B2)', () => {
    expect(Object.keys(translateDict).sort()).toEqual(['deeplKey', 'enabled', 'llmModel', 'mode', 'provider', 'targetLanguage'])
    expect(translateDict.enabled.meta.default).toBe(true)
    expect(translateDict.mode.meta.default).toBe('fulltext')
    expect(translateDict.targetLanguage.meta.default).toBe('auto')
    expect(translateDict.provider.meta.default).toBe('auto')
    expect(translateDict.deeplKey.meta.default).toBe('')
    expect(translateDict.llmModel.meta.default).toBe('')
  })

  it('Config declares the viewport size node with T40a defaults and range validation (plan-011 T42)', () => {
    const viewportDict = (host.Config as unknown as {
      dict: { viewport: { dict: Record<string, ViewportSchemaField> } }
    }).dict.viewport.dict
    expect(Object.keys(viewportDict).sort()).toEqual(['mobileHeight', 'mobileWidth', 'padHeight', 'padWidth'])
    expect(viewportDict.mobileWidth!.meta.default).toBe(390)
    expect(viewportDict.mobileHeight!.meta.default).toBe(844)
    expect(viewportDict.padWidth!.meta.default).toBe(820)
    expect(viewportDict.padHeight!.meta.default).toBe(1180)
    for (const [name, field] of Object.entries(viewportDict)) {
      expect(field.meta.volatile, name).toBe(true)
      expect(field.meta.max, name).toBe(4096)
    }
    expect(viewportDict.mobileWidth!.meta.min).toBe(240)
    expect(viewportDict.mobileHeight!.meta.min).toBe(320)
    expect(viewportDict.padWidth!.meta.min).toBe(480)
    expect(viewportDict.padHeight!.meta.min).toBe(640)
  })

  it('Config declares the reachability tuning node with the shared defaults (takeover 2026-12-20 B5, ruling 4-B)', () => {
    const tuningDict = (host.Config as unknown as {
      dict: { tuning: { dict: Record<string, ViewportSchemaField> } }
    }).dict.tuning.dict
    expect(Object.keys(tuningDict).sort()).toEqual(['edgeConcurrency', 'googleConcurrency', 'llmConcurrency', 'probeCacheMs', 'probeTimeoutMs'])
    expect(tuningDict.probeTimeoutMs!.meta.default).toBe(2500)
    expect(tuningDict.probeCacheMs!.meta.default).toBe(300000)
    expect(tuningDict.googleConcurrency!.meta.default).toBe(5)
    expect(tuningDict.edgeConcurrency!.meta.default).toBe(5)
    expect(tuningDict.llmConcurrency!.meta.default).toBe(2)
    for (const [name, field] of Object.entries(tuningDict)) {
      expect(field.meta.volatile, name).toBe(true)
    }
  })

  it('apply accepts a config with plain-number tuning without breaking the llm injection (B5 wiring)', () => {
    const provide = vi.fn()
    const injections: Array<[string[], (scope: unknown) => void]> = []
    const ctx = {
      reflect: { provide },
      inject: vi.fn((names: string[], fn: (scope: unknown) => void) => { injections.push([names, fn]) }),
    }
    host.apply(ctx as never, { tuning: { probeTimeoutMs: 4000, probeCacheMs: 60000, googleConcurrency: 1, edgeConcurrency: 1, llmConcurrency: 1 } } as never)
    injections[0]![1]({ reflect: { provide }, llm: { stream: undefined } })
    expect(provide).toHaveBeenCalledTimes(1)
    // and a get-ref shaped value (the live volatile protocol) reads through too
    const getRefInjections: Array<[string[], (scope: unknown) => void]> = []
    const ctx2 = {
      reflect: { provide },
      inject: vi.fn((names: string[], fn: (scope: unknown) => void) => { getRefInjections.push([names, fn]) }),
    }
    host.apply(ctx2 as never, { tuning: { probeTimeoutMs: { get: () => 4000 } } } as never)
    getRefInjections[0]![1]({ reflect: { provide }, llm: { stream: undefined } })
    expect(provide).toHaveBeenCalledTimes(2)
  })

  it('every field is volatile (user-editable live; profile-patch persisted)', () => {
    for (const field of Object.values(translateDict)) {
      expect(field.meta.volatile, Object.keys(translateDict).join(',')).toBe(true)
    }
  })
})
