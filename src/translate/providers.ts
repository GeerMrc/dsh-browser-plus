/** Translation providers behind the host remote service (ADR-0006): host Node
 * fetch only — the guest never issues translation network requests. */
import { RemoteError, remoteErrorOf } from '@deepseek-ai/dsh-typert-protocol'

/** Selectable provider ids; google-free needs no key, deepl uses a user key. */
export type TranslateProviderId = 'google-free' | 'deepl' | 'bing-free' | 'dsh-llm'

/** Config-level provider selector: a concrete provider or 'auto' reachability
 * routing — the single source every client-side union consumes (type-only
 * imports keep the client bundle free of this module's runtime imports). */
export type TranslateProviderSetting = TranslateProviderId | 'auto'

/** One classified translation request for a provider. */
export interface BrowserPlusTranslateCall {
  readonly segments: readonly string[]
  readonly target: string
  readonly source?: string
}

/** A provider implementation behind the remote service. */
export interface BrowserPlusTranslateProvider {
  readonly id: TranslateProviderId
  /** @returns one translation per input segment, index-aligned. */
  translate(call: BrowserPlusTranslateCall, signal: AbortSignal): Promise<readonly string[]>
}

/** Fixed v1 retry ladder (plan-005): applied to rate-limit and network failures only. */
export const RETRY_DELAYS_MS: readonly [number, number, number] = [1000, 2000, 4000]
/** Fixed v1 per-request timeout folded into every outbound fetch. */
export const REQUEST_TIMEOUT_MS = 20000
/** The free Google endpoint used without a key (client=gtx). */
export const GOOGLE_FREE_ENDPOINT = 'https://translate.googleapis.com/translate_a/t'
/** The DeepL free API endpoint used with a user-supplied key. */
export const DEEPL_ENDPOINT = 'https://api-free.deepl.com/v2/translate'
/** The Edge authless translate endpoint (T37; live-probed: JSON array in, ordered translations out). */
export const EDGE_TRANSLATE_ENDPOINT = 'https://edge.microsoft.com/translate/translatetext'
/** Browser User-Agent the Edge endpoint expects (it rejects obvious non-browser clients). */
export const EDGE_USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0'
/** Concurrent gtx requests per batch; keeps burst sizes polite. */
const GOOGLE_CONCURRENCY = 5
/** Concurrent Edge translate requests per batch (same politeness budget). */
const EDGE_CONCURRENCY = 5
/** Concurrent LLM stream calls (T47 community-norm politeness). */
const LLM_CONCURRENCY = 2
/** Reachability probe timeout per source. */
const PROBE_TIMEOUT_MS = 2500
/** How long a probe result stays cached by default. */
const PROBE_CACHE_MS = 5 * 60_000

/**
 * Host-read reachability tunables (takeover B5, ruling 4-B): deployment-varying
 * knobs surfaced as Config fields; providers keep these single-source defaults.
 */
export interface BrowserPlusTranslateTuning {
  /** Abort timeout for one auto-route reachability probe. */
  readonly probeTimeoutMs: number
  /** How long an auto-route probe result stays cached. */
  readonly probeCacheMs: number
  /** Concurrent requests for the google-free source. */
  readonly googleConcurrency: number
  /** Concurrent requests for the bing-free (Edge) source. */
  readonly edgeConcurrency: number
  /** Concurrent stream calls for the dsh-llm source. */
  readonly llmConcurrency: number
}

/** Defaults for the tuning knobs — the Config schema and the providers read here. */
export const DEFAULT_TRANSLATE_TUNING: BrowserPlusTranslateTuning = {
  probeTimeoutMs: PROBE_TIMEOUT_MS,
  probeCacheMs: PROBE_CACHE_MS,
  googleConcurrency: GOOGLE_CONCURRENCY,
  edgeConcurrency: EDGE_CONCURRENCY,
  llmConcurrency: LLM_CONCURRENCY,
}

/** Concurrency override accepted by the batch providers. */
export interface ProviderConcurrencyOptions {
  /** @returns the concurrent in-flight request budget for this provider. */
  readonly concurrency?: number
}

/**
 * Build an owner-namespaced RemoteError for one classified failure.
 * @param code - the six-code suffix after `browserPlusTranslate/`.
 * @param reason - human diagnostic mirrored into details.
 */
function failure(code: 'rate-limited' | 'network' | 'invalid-key' | 'language-unsupported' | 'provider-failed', reason: string): RemoteError {
  return new RemoteError(`browserPlusTranslate/${code}`, reason, { reason })
}

/**
 * Await one backoff delay, rejecting early when the caller aborts.
 * @param ms - delay from the retry ladder.
 * @param signal - caller cancellation.
 */
function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = (): void => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    if (signal.aborted) onAbort()
    else signal.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * Run one operation with the fixed retry ladder; transport throws are
 * classified first (network is retryable), rate-limit failures retry, and a
 * caller abort always rethrows as-is.
 * @param run - one attempt.
 * @param signal - caller cancellation honored between attempts.
 */
async function withBackoff<T>(run: () => Promise<T>, signal: AbortSignal): Promise<T> {
  signal.throwIfAborted()
  let attempt = 0
  for (;;) {
    try {
      return await run()
    } catch (error) {
      signal.throwIfAborted()
      const classified = classifyTransport(error)
      const retryable = classified.code === 'browserPlusTranslate/rate-limited' || classified.code === 'browserPlusTranslate/network'
      if (attempt >= RETRY_DELAYS_MS.length || !retryable) throw classified
      await delay(RETRY_DELAYS_MS[attempt] as number, signal)
      attempt++
    }
  }
}

/**
 * Fold any unclassified transport throw (network reject, folded timeout) into
 * the network classification; already-classified failures pass through.
 */
function classifyTransport(error: unknown): RemoteError {
  const classified = remoteErrorOf(error)
  return classified ?? failure('network', error instanceof Error ? error.message : String(error))
}

/**
 * Read a non-2xx response into its provider classification.
 * @param provider - id for diagnostics.
 * @param status - HTTP status.
 * @param response - the failed response; its body is read best-effort.
 */
async function classifyFailure(provider: TranslateProviderId, status: number, response: Response): Promise<never> {
  let body = ''
  try { body = await response.text() } catch { /* best-effort diagnostic only */ }
  if (status === 429) throw failure('rate-limited', `${provider} responded 429`)
  if (provider === 'google-free') {
    if (status === 400) throw failure('language-unsupported', `google-free rejected the language pair (${body.slice(0, 120)})`)
    throw failure('provider-failed', `google-free responded ${status} (${body.slice(0, 120)})`)
  }
  if (provider === 'bing-free') {
    if (status === 400) throw failure('language-unsupported', `edge rejected the language pair (${body.slice(0, 120)})`)
    if (status === 403) throw failure('provider-failed', `edge refused the client (${body.slice(0, 120)})`)
    throw failure('provider-failed', `edge responded ${status} (${body.slice(0, 120)})`)
  }
  if (status === 401 || status === 403) throw failure('invalid-key', `deepl rejected the key (${status})`)
  if (status === 400 && /lang|target|source|value/ui.test(body)) {
    throw failure('language-unsupported', `deepl rejected the language pair (${body.slice(0, 120)})`)
  }
  throw failure('provider-failed', `deepl responded ${status} (${body.slice(0, 120)})`)
}

/**
 * Merge a caller signal with the fixed request timeout (or a test-supplied
 * span): the returned signal aborts with whichever fires first, so a
 * connection black hole can never hang a batch without a terminal state.
 */
export function mergeRequestSignal(signal: AbortSignal, timeoutMs: number = REQUEST_TIMEOUT_MS): AbortSignal {
  return signal.aborted ? signal : AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
}

/** Issue one fetch whose lifetime ends with the caller signal or the fixed timeout. */
async function fetchWithTimeout(fetchImpl: typeof fetch, input: string, init: RequestInit, signal: AbortSignal): Promise<Response> {
  return await fetchImpl(input, { ...init, signal: mergeRequestSignal(signal) })
}

/**
 * Map items through an async worker with fixed concurrency, preserving order.
 * @param items - ordered inputs.
 * @param limit - concurrent workers.
 * @param worker - async transform for one item.
 */
async function mapPool<T, R>(items: readonly T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length)
  let cursor = 0
  const run = async (): Promise<void> => {
    for (;;) {
      const index = cursor++
      if (index >= items.length) return
      results[index] = await worker(items[index] as T)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run))
  return results
}

/**
 * The free Google provider (T36 batching): segments travel as repeated `q`
 * parameters on the `translate_a/t` endpoint, which answers a flat string
 * array aligned by index. Batches cap at 25 segments and at a POST-ENCODING
 * URL budget — CJK expands ~9x under encodeURIComponent and an overlong URL
 * would die as an unrerunnable 4xx before any alignment check. A misaligned
 * answer (or a multi-segment 400) folds the batch by halving down to single
 * segments; a single-segment 400 is a genuine language-pair refusal. Batches
 * run five at a time, each with its own retry ladder and timeout.
 * @param fetchImpl - transport, overridable for tests.
 */
export function createGoogleFreeProvider(fetchImpl: typeof fetch = globalThis.fetch, options: ProviderConcurrencyOptions = {}): BrowserPlusTranslateProvider {
  return {
    id: 'google-free',
    async translate(call, signal) {
      signal.throwIfAborted()

      /** Split segments into batches under both caps (25 segments, encoded URL length). */
      const splitBatches = (segments: readonly string[]): readonly (readonly string[])[] => {
        const batches: (readonly string[])[] = []
        let current: string[] = []
        let length = (`${GOOGLE_FREE_ENDPOINT}?client=gtx&dt=t&sl=${encodeURIComponent(call.source ?? 'auto')}`
          + `&tl=${encodeURIComponent(call.target)}`).length
        for (const segment of segments) {
          const encoded = `&q=${encodeURIComponent(segment)}`.length
          if (current.length > 0 && (current.length >= 25 || length + encoded > 7000)) {
            batches.push(current)
            current = []
          }
          current.push(segment)
          length += encoded
        }
        if (current.length > 0) batches.push(current)
        return batches
      }

      /**
       * Request one batch; throws foldable `provider-failed` on a misaligned
       * answer or a multi-segment 400 so the group translator can halve it.
       */
      const requestBatch = async (batch: readonly string[]): Promise<string[]> => {
        const url = `${GOOGLE_FREE_ENDPOINT}?client=gtx&dt=t&sl=${encodeURIComponent(call.source ?? 'auto')}`
          + `&tl=${encodeURIComponent(call.target)}${batch.map(segment => `&q=${encodeURIComponent(segment)}`).join('')}`
        const response = await fetchWithTimeout(fetchImpl, url, { signal }, signal)
        if (!response.ok) {
          if (response.status === 400 && batch.length > 1) throw failure('provider-failed', 'google-free rejected a batch (folding)')
          await classifyFailure('google-free', response.status, response)
        }
        let data: unknown
        try { data = await response.json() } catch (error) { throw classifyTransport(error) }
        // Live shapes: client=gtx answers [translation, detectedLang] pairs;
        // dict-chrome-ex clients answer flat strings. Accept both, index-aligned.
        const entries = Array.isArray(data) && data.length === batch.length
          ? data.map(entry => typeof entry === 'string' ? entry : Array.isArray(entry) && typeof entry[0] === 'string' ? entry[0] : undefined)
          : undefined
        if (entries === undefined || entries.some(entry => entry === undefined)) {
          throw failure('provider-failed', 'google-free batch answer misaligned (folding)')
        }
        return entries as string[]
      }

      /** Try one group; fold a misaligned or rejected multi-segment group by halving. */
      const translateGroup = async (group: readonly string[]): Promise<string[]> => {
        try {
          return await withBackoff(() => requestBatch(group), signal)
        } catch (error) {
          const classified = remoteErrorOf(error)
          const foldable = classified !== undefined && classified.code === 'browserPlusTranslate/provider-failed' && group.length > 1
          if (!foldable) throw classified ?? classifyTransport(error)
          const mid = Math.ceil(group.length / 2)
          return [...await translateGroup(group.slice(0, mid)), ...await translateGroup(group.slice(mid))]
        }
      }

      const batches = splitBatches(call.segments)
      const translated = await mapPool(batches, options.concurrency ?? GOOGLE_CONCURRENCY, translateGroup)
      return translated.flat()
    },
  }
}

/**
 * The DeepL free provider: the whole batch in one POST (native multi-text
 * support), one shared retry ladder and timeout.
 * @param key - user-supplied DeepL API key (plaintext by design; the settings
 * row carries the risk warning).
 * @param fetchImpl - transport, overridable for tests.
 */
export function createDeeplProvider(key: string, fetchImpl: typeof fetch = globalThis.fetch): BrowserPlusTranslateProvider {
  return {
    id: 'deepl',
    async translate(call, signal) {
      signal.throwIfAborted()
      if (key === '') throw failure('invalid-key', 'deepl requires an API key')
      try {
        return await withBackoff(async () => {
          const response = await fetchWithTimeout(fetchImpl, DEEPL_ENDPOINT, {
            method: 'POST',
            headers: { authorization: `DeepL-Auth-Key ${key}`, 'content-type': 'application/json' },
            body: JSON.stringify({
              text: call.segments,
              target_lang: call.target,
              ...(call.source === undefined ? {} : { source_lang: call.source }),
            }),
          }, signal)
          if (!response.ok) await classifyFailure('deepl', response.status, response)
          let data: unknown
          try { data = await response.json() } catch (error) { throw classifyTransport(error) }
          const translations = (data as { translations?: unknown }).translations
          if (!Array.isArray(translations) || translations.some(entry => typeof (entry as { text?: unknown })?.text !== 'string')) {
            throw failure('provider-failed', 'unexpected deepl response shape')
          }
          return translations.map(entry => (entry as { text: string }).text)
        }, signal)
      } catch (error) {
        throw classifyTransport(error)
      }
    },
  }
}

/**
 * The Edge authless provider (T37): POST the segment array to the Edge
 * translate endpoint — no token, no key, native batch, answers ordered
 * `[{translations:[{text}]}]` (live-probed shape). Batches cap at 50
 * segments per request; a misaligned answer is provider-failed without
 * folding (structured JSON answers do not half-align).
 * @param fetchImpl - transport, overridable for tests.
 */
export function createEdgeProvider(fetchImpl: typeof fetch = globalThis.fetch, options: ProviderConcurrencyOptions = {}): BrowserPlusTranslateProvider {
  return {
    id: 'bing-free',
    async translate(call, signal) {
      signal.throwIfAborted()
      const batches: (readonly string[])[] = []
      for (let index = 0; index < call.segments.length; index += 50) {
        batches.push(call.segments.slice(index, index + 50))
      }
      const translateBatch = async (batch: readonly string[]): Promise<string[]> => {
        try {
          return await withBackoff(async () => {
            const url = `${EDGE_TRANSLATE_ENDPOINT}?isEnterpriseClient=false&to=${encodeURIComponent(call.target)}`
              + (call.source === undefined ? '' : `&from=${encodeURIComponent(call.source)}`)
            const response = await fetchWithTimeout(fetchImpl, url, {
              method: 'POST',
              headers: { 'content-type': 'application/json', 'user-agent': EDGE_USER_AGENT },
              body: JSON.stringify(batch),
            }, signal)
            if (!response.ok) await classifyFailure('bing-free', response.status, response)
            let data: unknown
            try { data = await response.json() } catch (error) { throw classifyTransport(error) }
            const texts = Array.isArray(data) && data.length === batch.length
              ? data.map(entry => {
                  const text = (entry as { translations?: { text?: unknown }[] } | null)?.translations?.[0]?.text
                  return typeof text === 'string' ? text : undefined
                })
              : undefined
            if (texts === undefined || texts.some(text => text === undefined)) {
              throw failure('provider-failed', 'edge batch answer misaligned')
            }
            return texts as string[]
          }, signal)
        } catch (error) {
          throw classifyTransport(error)
        }
      }
      const translated = await mapPool(batches, options.concurrency ?? EDGE_CONCURRENCY, translateBatch)
      return translated.flat()
    },
  }
}

/** Failure codes that make a source worth rotating away from mid-translation. */
const ROTATABLE_CODES = new Set(['browserPlusTranslate/rate-limited', 'browserPlusTranslate/network'])

/** Options for the auto router. */
export interface AutoRouterOptions {
  /** Candidate sources in preference order. */
  readonly providers: readonly BrowserPlusTranslateProvider[]
  /** Target language for the harmless one-segment reachability probe. */
  readonly probeTarget: string
  /** Abort timeout for one reachability probe (defaults to the tuning knob). */
  readonly probeTimeoutMs?: number
  /** How long a probe result stays cached. */
  readonly cacheMs: number
}

/**
 * Reachability-aware source routing (T37 `auto`): the first call probes each
 * source with a harmless one-segment request (2.5s timeout each) and caches
 * the reachable order; translations then use the first reachable source and
 * rotate to the next on rate-limit/network failures. When every probe fails
 * the sources are still tried in their original order so the real error
 * surfaces.
 */
/** The service's 'auto' dispatch target: probe, cache, and rotate across sources. */
export interface AutoTranslateRouter {
  translate(call: BrowserPlusTranslateCall, signal: AbortSignal): Promise<readonly string[]>
}

export function createAutoRouter(options: AutoRouterOptions): AutoTranslateRouter {
  let cache: { until: number; order: readonly BrowserPlusTranslateProvider[] } | undefined
  return {
    async translate(call, signal) {
      signal.throwIfAborted()
      if (cache === undefined || cache.until < Date.now()) {
        const reachable: BrowserPlusTranslateProvider[] = []
        for (const provider of options.providers) {
          const probe = AbortSignal.any([signal, AbortSignal.timeout(options.probeTimeoutMs ?? PROBE_TIMEOUT_MS)])
          try {
            await provider.translate({ segments: ['hi'], target: options.probeTarget }, probe)
            reachable.push(provider)
          } catch {
            /* unreachable for now — try later sources */
          }
        }
        cache = { until: Date.now() + options.cacheMs, order: reachable.length > 0 ? reachable : options.providers }
      }
      let lastError: unknown
      for (const provider of cache.order) {
        try {
          return await provider.translate(call, signal)
        } catch (error) {
          lastError = error
          const classified = remoteErrorOf(error)
          if (classified === undefined || !ROTATABLE_CODES.has(classified.code)) throw classified ?? classifyTransport(error)
        }
      }
      throw classifyTransport(lastError)
    },
  }
}

/** Minimal typing for the host LlmRuntime face this provider consumes. */
export interface DshLlmFace {
  stream(options: {
    provider: string
    model: string
    system?: string
    messages: { role: 'user'; content: { type: 'text'; text: string }[] }[]
    temperature?: number
    maxTokens?: number
    signal?: AbortSignal
  }): AsyncIterable<{ type: string; text?: string; reason?: { kind: string; failure?: { code: string; message: string } } }>
}

/**
 * Map a finish reason onto the translation taxonomy. An aborted finish with
 * an unrecognized code is the host's conversion of a signal abort (a bare
 * AbortError normalizes to UNKNOWN there) — exactly where the 120s batch cap
 * lands — so it classifies network and rides the existing retry ladder; a
 * caller cancel rethrows raw long before this mapping (withBackoff's
 * throwIfAborted).
 */
function llmFinishCode(kind: string, code: string): 'rate-limited' | 'invalid-key' | 'network' | 'provider-failed' {
  if (code === 'RATE_LIMIT') return 'rate-limited'
  if (code === 'AUTH' || code === 'NO_ADAPTER') return 'invalid-key'
  return kind === 'aborted' ? 'network' : 'provider-failed'
}

/** T47 caps for one LLM stream call (community norms: <=10 segments, <=2000 chars). */
const LLM_BATCH_SEGMENTS = 10
const LLM_BATCH_CHARS = 2000
/** T47 wall-clock cap per stream call (community ~101s; the official 5-minute idle watchdog only covers chunk-less hangs). */
export const LLM_BATCH_TIMEOUT_MS = 120000

/** Split segments into stream batches under both caps (a single segment always forms its own batch). */
const splitLlmBatches = (segments: readonly string[]): readonly (readonly string[])[] => {
  const batches: (readonly string[])[] = []
  let current: string[] = []
  let chars = 0
  for (const segment of segments) {
    if (current.length > 0 && (current.length >= LLM_BATCH_SEGMENTS || chars + segment.length > LLM_BATCH_CHARS)) {
      batches.push(current)
      current = []
      chars = 0
    }
    current.push(segment)
    chars += segment.length
  }
  if (current.length > 0) batches.push(current)
  return batches
}

const FULLWIDTH_DIGITS = '０１２３４５６７８９'
/** A leading row index as models echo it: optional ** bold, digits (half/full width), and a separator from the family. */
const ECHOED_INDEX = /^\s*\*{0,2}([0-9０-９]+)\s*[.．、)）]\*{0,2}\s*/

/**
 * Strip a leading row index ONLY when it equals the row's expected ordinal —
 * a blanket strip would eat legitimate digit-leading translations (e.g. a list item that starts with "3.").
 * @param line - one output line.
 * @param expected - the 1-based ordinal this row occupies.
 */
function stripMatchedIndex(line: string, expected: number): string {
  const match = line.match(ECHOED_INDEX)
  if (match === null) return line
  let numeric = ''
  for (const ch of match[1]!) {
    const idx = FULLWIDTH_DIGITS.indexOf(ch)
    numeric += idx >= 0 ? String(idx) : ch
  }
  return Number(numeric) === expected ? line.slice(match[0].length) : line
}

/**
 * The DSH-model provider (T38 + T47 pipeline): incoming segments split into
 * small stream batches (10 segments / 2000 chars, two at a time, order
 * preserved); each batch goes out as numbered lines whose echoed indices are
 * stripped by expected-ordinal match before the count check; a misaligned
 * batch folds in half ONCE and a still-misaligned half degrades to
 * un-numbered single-segment calls (never the old full regeneration tree);
 * every stream call carries a 120s wall-clock cap classified as network into
 * the existing retry ladder, and the single-segment system prompt drops the
 * numbered-line wording.
 */
export function createDshLlmProvider(llm: DshLlmFace, providerId: string, model: string, options: ProviderConcurrencyOptions = {}): BrowserPlusTranslateProvider {
  const LLM_POOL = options.concurrency ?? LLM_CONCURRENCY
  const NUMBERED_SYSTEM = (target: string): string =>
    `You are a translation engine. Translate every numbered input line into ${target} and output ONLY the translations — one output line per input line, in order, preserving the line count exactly, without numbers, without commentary.`
  const SINGLE_SYSTEM = (target: string): string =>
    `You are a translation engine. Translate the given text into ${target}. Output only the translation, without commentary.`

  const readLines = (text: string): readonly string[] => text.replace(/\n+$/u, '').split('\n')

  /** Consume one stream into text; throws classified failures. */
  const consume = async (system: string, prompt: string, maxTokens: number, signal: AbortSignal): Promise<string> => {
    let text = ''
    let finish: { kind: string; failure?: { code: string; message: string } } | undefined
    for await (const chunk of llm.stream({
      provider: providerId,
      model,
      system,
      messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
      temperature: 0,
      maxTokens,
      signal: mergeRequestSignal(signal, LLM_BATCH_TIMEOUT_MS),
    })) {
      if (chunk.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text
      else if (chunk.type === 'finish' && chunk.reason !== undefined) finish = chunk.reason
    }
    if (finish === undefined) throw failure('provider-failed', 'dsh-llm stream ended without a finish')
    if (finish.kind === 'error' || finish.kind === 'aborted') {
      throw failure(llmFinishCode(finish.kind, finish.failure?.code ?? 'UNKNOWN'), `dsh-llm ${finish.kind}: ${finish.failure?.message ?? finish.failure?.code ?? 'unknown'}`)
    }
    if (finish.kind !== 'stop') throw failure('provider-failed', `dsh-llm ended with ${finish.kind}`)
    return text
  }

  return {
    id: 'dsh-llm',
    async translate(call, signal) {
      signal.throwIfAborted()

      /** One numbered or single batch; count-checked after index stripping. */
      const translateGroup = async (group: readonly string[]): Promise<string[]> => {
        const numbered = group.length > 1
        const prompt = numbered
          ? group.map((segment, index) => `${String(index + 1)}. ${segment.replace(/\n/gu, ' ')}`).join('\n')
          : group[0]!.replace(/\n/gu, ' ')
        const system = numbered ? NUMBERED_SYSTEM(call.target) : SINGLE_SYSTEM(call.target)
        const maxTokens = Math.min(4096, Math.max(1024, group.join('').length * 3))
        const answer = await consume(system, prompt, maxTokens, signal)
        if (!numbered) return [answer]
        const lines = readLines(answer).map((line, index) => stripMatchedIndex(line, index + 1))
        if (lines.length !== group.length) throw failure('provider-failed', 'dsh-llm line count misaligned')
        return lines.slice()
      }

      /** A misaligned half degrades to un-numbered singles — never re-halves. */
      const translateHalf = async (half: readonly string[]): Promise<string[]> => {
        try {
          return await withBackoff(() => translateGroup(half), signal)
        } catch (error) {
          const classified = remoteErrorOf(error)
          const perSegment = classified !== undefined && classified.code === 'browserPlusTranslate/provider-failed'
          if (!perSegment) throw classified ?? classifyTransport(error)
          const singles = await mapPool(half, LLM_POOL, segment => withBackoff(() => translateGroup([segment]), signal))
          return singles.flat()
        }
      }

      /** The whole-call wrapper: fold once on misalignment, then halves go per-segment. */
      const translateWithFoldOnce = async (group: readonly string[]): Promise<string[]> => {
        try {
          return await withBackoff(() => translateGroup(group), signal)
        } catch (error) {
          const classified = remoteErrorOf(error)
          const foldable = classified !== undefined && classified.code === 'browserPlusTranslate/provider-failed' && group.length > 1
          if (!foldable) throw classified ?? classifyTransport(error)
          const mid = Math.ceil(group.length / 2)
          return [...await translateHalf(group.slice(0, mid)), ...await translateHalf(group.slice(mid))]
        }
      }

      const batches = splitLlmBatches(call.segments)
      const translated = await mapPool(batches, LLM_POOL, batch => translateWithFoldOnce(batch))
      return translated.flat()
    },
  }
}
