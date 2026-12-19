/** Client half of the translation Remote (ADR-0006): a handwritten Typert
 * contribution mounted through ctx.remote.$mount. The descriptors are plain
 * objects with zero-dependency strict validators, so the client bundle never
 * imports @deepseek-ai/dsh-typert-protocol at runtime (ADR-0003 baseline 9).
 * The wire fields must match the host method source parameters exactly — the
 * SRC gateway parses Function.toString and rejects mismatches; the contract is
 * pinned by tests/remote-descriptors.spec.ts. */
import type { Context } from '@deepseek-ai/cordis'
import type { InvocationDescriptor, TypertRemoteContribution } from '@deepseek-ai/dsh-typert-protocol'
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type { BrowserPlusTranslateRequest, BrowserPlusTranslateResult } from '../translate/service.ts'
import type { TranslateProviderSetting } from '../translate/providers.ts'

/** Runtime selector set typed against the single source (compile-time drift check). */
const PROVIDER_SETTINGS = ['google-free', 'deepl', 'bing-free', 'dsh-llm', 'auto'] as const satisfies readonly TranslateProviderSetting[]

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface TypertRemoteNamespaceMap {
    /** The handwritten browserPlusTranslate namespace this plugin mounts. */
    browserPlusTranslate: BrowserPlusTranslateNamespace
  }
}

/** The loose outcome shape consumers branch on; wire RemoteErrors satisfy it. */
export type BrowserPlusTranslateOutcome =
  | { readonly ok: true; readonly value: BrowserPlusTranslateResult }
  | { readonly ok: false; readonly error: { readonly code: string; readonly message: string } }

/** The mounted namespace face as the client sees it. */
export interface BrowserPlusTranslateNamespace {
  translate(request: BrowserPlusTranslateRequest, signal?: AbortSignal): Promise<unknown>
}

/** The stable face handed to the translation engine. */
export interface BrowserPlusTranslateFace {
  translate(request: BrowserPlusTranslateRequest, signal?: AbortSignal): Promise<BrowserPlusTranslateOutcome>
}

/**
 * Validate one request payload at the client boundary.
 * @param value - untrusted request object.
 * @returns the same value once it passes the shape checks.
 * @throws when any field is missing or malformed.
 */
function parseRequest(value: unknown): BrowserPlusTranslateRequest {
  if (typeof value !== 'object' || value === null) throw new Error('translate request must be an object')
  const request = value as { segments?: unknown; target?: unknown; source?: unknown; provider?: unknown; deeplKey?: unknown; llmModel?: unknown }
  if (!Array.isArray(request.segments) || request.segments.length === 0
    || request.segments.some(segment => typeof segment !== 'string' || segment === '')) {
    throw new Error('translate request segments must be non-empty strings')
  }
  if (typeof request.target !== 'string' || request.target === '') throw new Error('translate request target must be a non-empty string')
  if (request.source !== undefined && typeof request.source !== 'string') throw new Error('translate request source must be a string')
  if (!PROVIDER_SETTINGS.includes(request.provider as TranslateProviderSetting)) {
    throw new Error('translate request provider must be google-free, bing-free, deepl, dsh-llm, or auto')
  }
  if (request.deeplKey !== undefined && typeof request.deeplKey !== 'string') throw new Error('translate request deeplKey must be a string')
  if (request.llmModel !== undefined && typeof request.llmModel !== 'string') throw new Error('translate request llmModel must be a string')
  return value as BrowserPlusTranslateRequest
}

/**
 * Validate one result payload at the client boundary.
 * @param value - untrusted result object.
 * @returns the same value once it passes the shape checks.
 * @throws when any field is missing or malformed.
 */
function parseResult(value: unknown): BrowserPlusTranslateResult {
  if (typeof value !== 'object' || value === null) throw new Error('translate result must be an object')
  const result = value as { translations?: unknown; provider?: unknown }
  if (!Array.isArray(result.translations) || result.translations.some(text => typeof text !== 'string')) {
    throw new Error('translate result translations must be strings')
  }
  if (!PROVIDER_SETTINGS.includes(result.provider as TranslateProviderSetting)) throw new Error('translate result provider is unknown')
  return value as BrowserPlusTranslateResult
}

/** One strict codec wrapping a zero-dependency validator (mode is all the client checks). */
const strict = (typeSymbol: string, parse: (value: unknown) => unknown): InvocationDescriptor['result'] =>
  ({ mode: 'strict', typeSymbol, create: () => ({ parse }) })

/** The handwritten contribution; single direct method with cancellation. */
export const browserPlusTranslateContribution: TypertRemoteContribution = {
  package: 'dsh-browser-plus',
  descriptors: [{
    id: 'dsh-browser-plus#translate',
    service: 'browserPlusTranslate',
    namespace: 'browserPlusTranslate',
    method: 'translate',
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', codec: strict('dsh-browser-plus#translate.request', parseRequest) }],
    cancellation: { parameter: 'signal' },
    result: strict('dsh-browser-plus#translate.result', parseResult),
  }],
}

/**
 * Adapt one mounted namespace face into the stable engine face, folding any
 * assembly throw into the error branch.
 * @param namespace - the mounted remote.browserPlusTranslate service.
 */
export function translateFaceFromNamespace(namespace: BrowserPlusTranslateNamespace): BrowserPlusTranslateFace {
  return {
    translate: async (request, signal) => {
      try {
        const outcome = await namespace.translate(request, signal)
        const result = outcome as BrowserPlusTranslateOutcome
        if (result !== null && typeof result === 'object' && 'ok' in result) return result
        return { ok: false, error: { code: 'gateway/internal', message: 'unexpected translate outcome' } }
      } catch (error) {
        return { ok: false, error: { code: 'gateway/internal', message: error instanceof Error ? error.message : String(error) } }
      }
    },
  }
}

/** Read-side gate over the live face; the engine polls it per invocation. */
export interface BrowserPlusTranslateGate {
  /** @returns the live face, or undefined while the Remote is unavailable. */
  face(): BrowserPlusTranslateFace | undefined
  /** @param listener - called whenever the face appears or is replaced. */
  subscribe(listener: () => void): () => void
}

/**
 * Create a gate plus its writer side.
 * @returns the public gate and the setter the mount wiring owns.
 */
export function createTranslateGate(): { readonly gate: BrowserPlusTranslateGate; readonly setFace: (face: BrowserPlusTranslateFace | undefined) => void } {
  let current: BrowserPlusTranslateFace | undefined
  const listeners = new Set<() => void>()
  return {
    gate: {
      face: () => current,
      subscribe: (listener) => {
        listeners.add(listener)
        return () => { listeners.delete(listener) }
      },
    },
    setFace: (face) => {
      current = face
      for (const listener of [...listeners]) listener()
    },
  }
}

/**
 * Mount the contribution and publish the namespace face into the gate. Purely
 * additive wiring: without the remote service the plugin loads unchanged and
 * the gate stays empty (the engine degrades with a classified error).
 * @param ctx - client context.
 * @param setFace - the gate writer receiving the live face.
 */
export function mountBrowserPlusTranslate(ctx: Context, setFace: (face: BrowserPlusTranslateFace | undefined) => void): void {
  ctx.inject(['remote'], (scope) => {
    // Takeover B1c: the $mount await can outlive the injection scope. A flag
    // flipped by the scope's own teardown effect gates the post-await steps —
    // a dead scope releases the mounted resource immediately instead of
    // registering disposers onto it.
    let alive = true
    scope.effect(() => () => { alive = false }, 'dsh-browser-plus.translate.remote-guard')
    void (async () => {
      const dispose = await scope.remote.$mount(browserPlusTranslateContribution)
      if (!alive) { void dispose(); return }
      scope.effect(() => dispose, 'dsh-browser-plus.translate.remote')
      const wired = scope.inject(['remote.browserPlusTranslate'], (inner) => {
        inner.effect(() => {
          setFace(translateFaceFromNamespace(inner.remote.browserPlusTranslate))
          return () => { setFace(undefined) }
        }, 'dsh-browser-plus.translate.face')
      })
      void wired.then(() => {}, (error: unknown) => {
        // Takeover B1c: surface the injection failure — a silent dispose left
        // the gate permanently empty with no visibility.
        console.warn('browser-plus: translate namespace unavailable', error)
        void dispose()
      })
    })().catch((error: unknown) => {
      console.warn('browser-plus: translate remote unavailable', error)
    })
  })
}
