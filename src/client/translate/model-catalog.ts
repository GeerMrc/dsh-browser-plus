/** Model-catalog flattening for the dsh-llm settings row (T38). */
import type { BrowserPlusModelOption } from '../settings.ts'

/** Wire projection of the official ModelCatalog (the fields this module reads). */
export interface ModelCatalogWire {
  readonly ok: boolean
  readonly value?: {
    readonly groups?: readonly { readonly id: string; readonly name: string; readonly models: readonly { readonly id: string; readonly name: string }[] }[]
  }
}

/**
 * Flatten one modelCatalog RemoteResult envelope into 'provider/model'
 * select options. The official generated client face resolves to
 * RemoteResult<ModelCatalog> ({ok:true,value}|{ok:false,error}) — every
 * official consumer unwraps it (ui-settings-models store.ts:220,
 * ui-model-selection catalog.ts:56); a bare `.groups` read is always
 * undefined (stage-5 C-1).
 * @param response - the raw remote.session.modelCatalog() resolution.
 * @returns select options; empty when the call failed or listed nothing.
 */
export function flattenModelCatalogOptions(response: ModelCatalogWire | undefined): readonly BrowserPlusModelOption[] {
  const groups = response?.ok === true ? response.value?.groups : undefined
  return (groups ?? []).flatMap(group => group.models.map(model => ({ value: `${group.id}/${model.id}`, label: `${group.name} · ${model.name}` })))
}
