// T38 stage-5 C-1: the modelCatalog loader must unwrap the RemoteResult
// envelope ({ok:true,value}|{ok:false,error}) — the bare .groups read that
// shipped in alpha.14 always yielded undefined, leaving the model row empty.
import { describe, expect, it } from 'vitest'
import { flattenModelCatalogOptions, type ModelCatalogWire } from '../src/client/translate/model-catalog.ts'

describe('flattenModelCatalogOptions (stage-5 C-1)', () => {
  const envelope: ModelCatalogWire = {
    ok: true,
    value: {
      groups: [
        { id: 'deepseek-official', name: 'DeepSeek', models: [{ id: 'deepseek-chat', name: 'deepseek-chat' }] },
        { id: 'pi-ai', name: 'Pi', models: [{ id: 'gpt-x', name: 'GPT-X' }, { id: 'gpt-y', name: 'GPT-Y' }] },
      ],
    },
  }

  it('unwraps the ok envelope and flattens groups into provider/model options', () => {
    expect(flattenModelCatalogOptions(envelope)).toEqual([
      { value: 'deepseek-official/deepseek-chat', label: 'DeepSeek · deepseek-chat' },
      { value: 'pi-ai/gpt-x', label: 'Pi · GPT-X' },
      { value: 'pi-ai/gpt-y', label: 'Pi · GPT-Y' },
    ])
  })

  it('a failed call (ok:false) or an absent catalog yields no options', () => {
    expect(flattenModelCatalogOptions({ ok: false } as ModelCatalogWire)).toEqual([])
    expect(flattenModelCatalogOptions(undefined)).toEqual([])
  })

  it('a bare {groups} shape without the envelope is NOT readable (the alpha.14 bug stays red)', () => {
    // Mirrors the real wire: the generated client face resolves RemoteResult.
    // Reading .groups off the envelope top level was always undefined.
    expect(flattenModelCatalogOptions({ groups: [{ id: 'x', name: 'X', models: [{ id: 'm', name: 'M' }] }] } as unknown as ModelCatalogWire)).toEqual([])
  })
})
