/** Host translation remote service (ADR-0006): TypertRemoteService under the
 * `browserPlusTranslate` wire namespace; the Gateway discovers it through the
 * SRC binding, so the method parameter names ARE the wire contract (the client
 * descriptors in src/client/remote-translate.ts must stay in lockstep). */
import type { Context } from '@deepseek-ai/cordis'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { createAutoRouter, createDeeplProvider, createDshLlmProvider, createEdgeProvider, createGoogleFreeProvider, DEFAULT_TRANSLATE_TUNING, type BrowserPlusTranslateTuning, type DshLlmFace, type TranslateProviderId } from './providers.ts'

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    'browserPlusTranslate/rate-limited': { readonly reason: string }
    'browserPlusTranslate/network': { readonly reason: string }
    'browserPlusTranslate/invalid-key': { readonly reason: string }
    'browserPlusTranslate/language-unsupported': { readonly reason: string }
    'browserPlusTranslate/batch-invalid': { readonly reason: string }
    'browserPlusTranslate/provider-failed': { readonly reason: string }
  }
}

/** One translation invocation: a capped batch plus the client-read settings. */
export interface BrowserPlusTranslateRequest {
  readonly segments: readonly string[]
  readonly target: string
  readonly source?: string
  /** A concrete source, or 'auto' for the reachability router (T37). */
  readonly provider: TranslateProviderId | 'auto'
  readonly deeplKey?: string
  /** 'provider/model' composite for provider='dsh-llm' (T38). */
  readonly llmModel?: string
}

/** Index-aligned translations echoing the provider that produced them. */
export interface BrowserPlusTranslateResult {
  readonly translations: readonly string[]
  readonly provider: TranslateProviderId | 'auto'
}

/** Fixed v1 batch caps (plan-005 T30); the client engine paginates below them. */
export const MAX_SEGMENTS = 200
export const MAX_SEGMENT_CHARS = 2000
export const MAX_TOTAL_CHARS = 16000

/**
 * Enforce the batch invariants before any transport work.
 * @param request - the incoming invocation payload.
 * @throws RemoteError `browserPlusTranslate/batch-invalid` on any violation.
 */
function validateBatch(request: BrowserPlusTranslateRequest): void {
  const reject = (reason: string): never => {
    throw new RemoteError('browserPlusTranslate/batch-invalid', reason, { reason })
  }
  if (!Array.isArray(request.segments) || request.segments.length === 0) reject('segments must be a non-empty array')
  if (request.segments.length > MAX_SEGMENTS) reject(`batch exceeds ${String(MAX_SEGMENTS)} segments`)
  let total = 0
  for (const segment of request.segments) {
    if (typeof segment !== 'string' || segment === '') reject('segments must be non-empty strings')
    if (segment.length > MAX_SEGMENT_CHARS) reject(`segment exceeds ${String(MAX_SEGMENT_CHARS)} characters`)
    total += segment.length
  }
  if (total > MAX_TOTAL_CHARS) reject(`batch exceeds ${String(MAX_TOTAL_CHARS)} characters in total`)
}

/**
 * The translation Remote service. Constructed from the host `apply` with the
 * owning fiber's Context; the Service base self-registers and the Gateway
 * claims `browserPlusTranslate/translate` through the SRC binding.
 */
export class BrowserPlusTranslateService extends TypertRemoteService {
  /** Reachability router for provider='auto' (probe cached per the tuning knobs). */
  private readonly auto: ReturnType<typeof createAutoRouter>
  private readonly tuning: BrowserPlusTranslateTuning

  /**
   * @param ctx - owning host fiber Context (must carry the llm service via
   * ctx.inject(['llm'], ...) in apply — T38 wiring).
   * @param llm - the host ctx.llm face for provider='dsh-llm'.
   * @param tuning - reachability knobs read from Config at construction
   * (takeover B5; a plugin reload re-reads them).
   */
  constructor(ctx: Context, private readonly llm: DshLlmFace | undefined = (ctx as Context & { llm?: DshLlmFace }).llm, tuning: BrowserPlusTranslateTuning = DEFAULT_TRANSLATE_TUNING) {
    super(ctx, 'browserPlusTranslate')
    this.tuning = tuning
    this.auto = createAutoRouter({
      providers: [createGoogleFreeProvider(globalThis.fetch, { concurrency: tuning.googleConcurrency }), createEdgeProvider(globalThis.fetch, { concurrency: tuning.edgeConcurrency })],
      probeTarget: 'en',
      probeTimeoutMs: tuning.probeTimeoutMs,
      cacheMs: tuning.probeCacheMs,
    })
  }

  /**
   * Translate one capped batch through the selected provider.
   * @param request - segments, language pair, provider selection, optional key.
   * @param signal - caller cancellation (transport-level, honored mid-retry).
   * @returns index-aligned translations.
   */
  @Remote
  async translate(request: BrowserPlusTranslateRequest, signal: AbortSignal): Promise<BrowserPlusTranslateResult> {
    signal.throwIfAborted()
    validateBatch(request)
    if (request.provider === 'dsh-llm') {
      const [providerId, model] = (request.llmModel ?? '').split('/')
      if (providerId === undefined || model === undefined || providerId === '' || model === '' || this.llm === undefined) {
        throw new RemoteError('browserPlusTranslate/invalid-key', 'dsh-llm requires a selected model', { reason: 'no-model' })
      }
      const translations = await createDshLlmProvider(this.llm, providerId, model, { concurrency: this.tuning.llmConcurrency }).translate({
        segments: request.segments,
        target: request.target,
        ...(request.source === undefined ? {} : { source: request.source }),
      }, signal)
      return { translations, provider: 'dsh-llm' }
    }
    const provider = request.provider === 'deepl'
      ? createDeeplProvider(request.deeplKey ?? '')
      : request.provider === 'auto'
        ? this.auto
        : request.provider === 'bing-free'
          ? createEdgeProvider(globalThis.fetch, { concurrency: this.tuning.edgeConcurrency })
          : createGoogleFreeProvider(globalThis.fetch, { concurrency: this.tuning.googleConcurrency })
    const translations = await provider.translate({
      segments: request.segments,
      target: request.target,
      ...(request.source === undefined ? {} : { source: request.source }),
    }, signal)
    return { translations, provider: request.provider }
  }
}
