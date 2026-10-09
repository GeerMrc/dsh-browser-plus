/** Translation providers behind the host remote service (ADR-0006): host Node
 * fetch only — the guest never issues translation network requests. */
import { RemoteError, remoteErrorOf } from '@deepseek-ai/dsh-typert-protocol'

/** Selectable provider ids; google-free needs no key, deepl uses a user key. */
export type TranslateProviderId = 'google-free' | 'deepl'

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
export const GOOGLE_FREE_ENDPOINT = 'https://translate.googleapis.com/translate_a/single'
/** The DeepL free API endpoint used with a user-supplied key. */
export const DEEPL_ENDPOINT = 'https://api-free.deepl.com/v2/translate'
/** Concurrent gtx requests per batch; keeps burst sizes polite. */
const GOOGLE_CONCURRENCY = 5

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
  if (status === 401 || status === 403) throw failure('invalid-key', `deepl rejected the key (${status})`)
  if (status === 400 && /lang|target|source|value/ui.test(body)) {
    throw failure('language-unsupported', `deepl rejected the language pair (${body.slice(0, 120)})`)
  }
  throw failure('provider-failed', `deepl responded ${status} (${body.slice(0, 120)})`)
}

/**
 * Issue one fetch whose lifetime ends with the caller signal or the fixed
 * timeout, whichever fires first.
 */
async function fetchWithTimeout(input: string, init: RequestInit, signal: AbortSignal): Promise<Response> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const merged = signal.aborted ? signal : AbortSignal.any([signal, timeout])
  return await fetch(input, { ...init, signal: merged })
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
 * The free Google provider: one gtx request per segment (deterministic
 * segment↔translation alignment), five concurrent requests at a time, each
 * with its own retry ladder and timeout.
 * @param fetchImpl - transport, overridable for tests.
 */
export function createGoogleFreeProvider(fetchImpl: typeof fetch = globalThis.fetch): BrowserPlusTranslateProvider {
  return {
    id: 'google-free',
    async translate(call, signal) {
      signal.throwIfAborted()
      const translateOne = async (segment: string): Promise<string> => {
        try {
          return await withBackoff(async () => {
            const url = `${GOOGLE_FREE_ENDPOINT}?client=gtx&dt=t&sl=${encodeURIComponent(call.source ?? 'auto')}`
              + `&tl=${encodeURIComponent(call.target)}&q=${encodeURIComponent(segment)}`
            const response = await fetchImpl(url, { signal })
            if (!response.ok) await classifyFailure('google-free', response.status, response)
            let data: unknown
            try { data = await response.json() } catch (error) { throw classifyTransport(error) }
            const pairs = Array.isArray(data) ? data[0] : undefined
            if (!Array.isArray(pairs)) throw failure('provider-failed', 'unexpected gtx response shape')
            return pairs.map(pair => Array.isArray(pair) && typeof pair[0] === 'string' ? pair[0] : '').join('')
          }, signal)
        } catch (error) {
          throw classifyTransport(error)
        }
      }
      return await mapPool(call.segments, GOOGLE_CONCURRENCY, translateOne)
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
          const response = await fetchImpl(DEEPL_ENDPOINT, {
            method: 'POST',
            headers: { authorization: `DeepL-Auth-Key ${key}`, 'content-type': 'application/json' },
            body: JSON.stringify({
              text: call.segments,
              target_lang: call.target,
              ...(call.source === undefined ? {} : { source_lang: call.source }),
            }),
            signal,
          })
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
