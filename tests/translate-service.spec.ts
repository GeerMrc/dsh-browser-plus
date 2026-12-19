// T30 host translation service: provider request shapes, the six-code error
// classification, retry backoff, batch limits, signal handling, and the SRC
// registration surface (TypertRemoteService binding + @Remote marker).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { remoteMethods, RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import {
  createDeeplProvider,
  createGoogleFreeProvider,
  GOOGLE_FREE_ENDPOINT,
  DEEPL_ENDPOINT,
  REQUEST_TIMEOUT_MS,
  RETRY_DELAYS_MS,
} from '../src/translate/providers.ts'
import { BrowserPlusTranslateService, type BrowserPlusTranslateRequest } from '../src/translate/service.ts'

interface FetchCall { readonly input: string | URL | Request; readonly init?: RequestInit }

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

/** translate_a/t body: a flat string array, one translation per q, index-aligned. */
function gtxBody(translated: readonly string[]): unknown {
  return [...translated]
}

/** Count q= parameters in one issued request URL. */
const qCount = (url: string): number => (url.match(/[?&]q=/g) ?? []).length

function deeplBody(translated: readonly string[]): unknown {
  return { translations: translated.map(text => ({ detected_source_language: 'EN', text })) }
}

const baseRequest = (overrides: Partial<BrowserPlusTranslateRequest> = {}): BrowserPlusTranslateRequest => ({
  segments: ['hello', 'world'],
  target: 'zh-CN',
  provider: 'google-free',
  ...overrides,
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('protocol constants (plan-005 T30)', () => {
  it('pins the retry ladder and the per-request timeout', () => {
    expect(RETRY_DELAYS_MS).toEqual([1000, 2000, 4000])
    expect(REQUEST_TIMEOUT_MS).toBe(20000)
  })
})

describe('google-free provider (mock HTTP, T36 batching)', () => {
  it('batches segments as repeated q params on the /t endpoint and maps the flat array by index', async () => {
    const calls: FetchCall[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      calls.push({ input })
      const url = String(input)
      const segments = [...url.matchAll(/[?&]q=([^&]*)/g)].map(match => decodeURIComponent(match[1]!.replace(/\+/g, ' ')))
      return jsonResponse(200, gtxBody(segments.map(segment => `zh(${segment})`)))
    }))
    const provider = createGoogleFreeProvider()
    const result = await provider.translate({ segments: ['hello', 'world', 'again'], target: 'zh-CN' }, new AbortController().signal)
    expect(result).toEqual(['zh(hello)', 'zh(world)', 'zh(again)'])
    expect(calls).toHaveLength(1)
    const url = String(calls[0]!.input)
    expect(url.startsWith(GOOGLE_FREE_ENDPOINT)).toBe(true)
    expect(url).toContain('translate_a/t')
    expect(url).toContain('client=gtx')
    expect(url).toContain('tl=zh-CN')
    expect(qCount(url)).toBe(3)
  })

  it('parses the live gtx pair shape ([translation, detectedLang]) — observed against the real endpoint', async () => {
    const calls: FetchCall[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      calls.push({ input })
      return jsonResponse(200, [['你好', 'en'], ['非常感谢', 'en']])
    }))
    const result = await createGoogleFreeProvider().translate({ segments: ['hello', 'thank you'], target: 'zh-CN' }, new AbortController().signal)
    expect(result).toEqual(['你好', '非常感谢'])
    expect(calls).toHaveLength(1)
  })

  it('honors an explicit source language as sl', async () => {
    const calls: FetchCall[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      calls.push({ input })
      return jsonResponse(200, gtxBody(['hi']))
    }))
    await createGoogleFreeProvider().translate({ segments: ['hello'], target: 'fr', source: 'en' }, new AbortController().signal)
    expect(String(calls[0]!.input)).toContain('sl=en')
  })

  it('caps batches at 25 segments: 60 short segments issue at most 3 requests', async () => {
    const calls: FetchCall[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      calls.push({ input })
      const url = String(input)
      const segments = [...url.matchAll(/[?&]q=([^&]*)/g)].map(match => decodeURIComponent(match[1]!.replace(/\+/g, ' ')))
      return jsonResponse(200, gtxBody(segments.map(segment => `t-${segment}`)))
    }))
    const segments = Array.from({ length: 60 }, (_, index) => `segment ${String(index)}`)
    const result = await createGoogleFreeProvider().translate({ segments, target: 'zh-CN' }, new AbortController().signal)
    expect(result).toEqual(segments.map(segment => `t-${segment}`))
    expect(calls.length).toBeLessThanOrEqual(3)
    expect(calls.every(call => qCount(String(call.input)) <= 25)).toBe(true)
  })

  it('honors the concurrency option: 1 serializes the batches strictly (takeover 2026-12-20 B5)', async () => {
    // Track the max in-flight fetch count; a 5ms async gap per call lets the
    // pool overlap whenever the budget allows, so the two budgets differ.
    const trackMax = (): { max: () => number } => {
      let inFlight = 0
      let max = 0
      vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
        inFlight += 1
        max = Math.max(max, inFlight)
        await new Promise(resolve => setTimeout(resolve, 5))
        inFlight -= 1
        const url = String(input)
        const segments = [...url.matchAll(/[?&]q=([^&]*)/g)].map(match => decodeURIComponent(match[1]!.replace(/\+/g, ' ')))
        return jsonResponse(200, gtxBody(segments.map(segment => `t-${segment}`)))
      }))
      return { max: () => max }
    }
    const segments = Array.from({ length: 51 }, (_, index) => `s${String(index)}`) // 3 batches of 25/25/1
    const serial = trackMax()
    await createGoogleFreeProvider(globalThis.fetch, { concurrency: 1 }).translate({ segments, target: 'zh-CN' }, new AbortController().signal)
    expect(serial.max()).toBe(1) // strictly one batch in flight at a time
    const parallel = trackMax()
    await createGoogleFreeProvider(globalThis.fetch).translate({ segments, target: 'zh-CN' }, new AbortController().signal)
    expect(parallel.max()).toBeGreaterThan(1) // the default budget overlaps batches — the knob matters
  })

  it('splits batches by the post-encoding URL budget (CJK expansion)', async () => {
    const calls: FetchCall[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      calls.push({ input })
      const url = String(input)
      const segments = [...url.matchAll(/[?&]q=([^&]*)/g)].map(match => decodeURIComponent(match[1]!.replace(/\+/g, ' ')))
      return jsonResponse(200, gtxBody(segments.map(segment => `译${segment.slice(0, 2)}`)))
    }))
    // 10 CJK segments x 120 chars: encoded each ~1080 chars; a 7000-char budget forces ~5 per batch -> >=2 requests
    const segments = Array.from({ length: 10 }, () => '内容'.repeat(60))
    await createGoogleFreeProvider().translate({ segments, target: 'zh-CN' }, new AbortController().signal)
    expect(calls.length).toBeGreaterThanOrEqual(2)
    expect(calls.every(call => String(call.input).length <= 7000)).toBe(true)
    expect(calls.every(call => qCount(String(call.input)) <= 25)).toBe(true)
  })

  it('folds a misaligned batch by splitting it and keeps index alignment', async () => {
    const calls: FetchCall[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      calls.push({ input })
      const url = String(input)
      const segments = [...url.matchAll(/[?&]q=([^&]*)/g)].map(match => decodeURIComponent(match[1]!.replace(/\+/g, ' ')))
      // Misalign only the first multi-segment batch (4 q -> 3 results); single-q and later halves align.
      if (segments.length === 4) return jsonResponse(200, gtxBody(['a', 'b', 'c']))
      return jsonResponse(200, gtxBody(segments.map(segment => `zh(${segment})`)))
    }))
    const result = await createGoogleFreeProvider().translate({ segments: ['s1', 's2', 's3', 's4'], target: 'zh-CN' }, new AbortController().signal)
    expect(result).toEqual(['zh(s1)', 'zh(s2)', 'zh(s3)', 'zh(s4)'])
    expect(calls.length).toBeGreaterThan(1)
  })

  it('a multi-segment 400 folds instead of surfacing language-unsupported; a single-segment 400 classifies language-unsupported without retry', async () => {
    const calls: FetchCall[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      calls.push({ input })
      const url = String(input)
      const segments = [...url.matchAll(/[?&]q=([^&]*)/g)].map(match => decodeURIComponent(match[1]!.replace(/\+/g, ' ')))
      if (segments.length > 1) return jsonResponse(400, {})
      if (segments[0] === 'x') return jsonResponse(400, {})
      return jsonResponse(200, gtxBody(['好']))
    }))
    const provider = createGoogleFreeProvider()
    // multi-segment 400 folds down to singles which succeed
    await expect(provider.translate({ segments: ['a', 'b'], target: 'zh-CN' }, new AbortController().signal)).resolves.toEqual(['好', '好'])
    const callsBefore = calls.length
    // single-segment 400 is a language-pair refusal: no retry, no fold
    await expect(provider.translate({ segments: ['x'], target: 'zh-CN' }, new AbortController().signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/language-unsupported' })
    expect(calls.length).toBe(callsBefore + 1)
  })

  it('retries a batch 429 once and succeeds after the first backoff delay', async () => {
    vi.useFakeTimers()
    let attempts = 0
    vi.stubGlobal('fetch', vi.fn(async () => {
      attempts++
      return attempts === 1 ? jsonResponse(429, {}) : jsonResponse(200, gtxBody(['你好', '世界']))
    }))
    const pending = createGoogleFreeProvider().translate({ segments: ['hello', 'world'], target: 'zh-CN' }, new AbortController().signal)
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0])
    await expect(pending).resolves.toEqual(['你好', '世界'])
    expect(attempts).toBe(2)
  })

  it('classifies exhausted 429s as rate-limited with the full backoff ladder', async () => {
    vi.useFakeTimers()
    let attempts = 0
    vi.stubGlobal('fetch', vi.fn(async () => {
      attempts++
      return jsonResponse(429, {})
    }))
    const pending = createGoogleFreeProvider().translate({ segments: ['hello'], target: 'zh-CN' }, new AbortController().signal)
    const assertion = expect(pending).rejects.toMatchObject({ code: 'browserPlusTranslate/rate-limited' })
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0] + RETRY_DELAYS_MS[1] + RETRY_DELAYS_MS[2])
    await assertion
    expect(attempts).toBe(4)
  })

  it('classifies other statuses as provider-failed without retrying', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(500, {}))
    vi.stubGlobal('fetch', fetchMock)
    await expect(createGoogleFreeProvider().translate({ segments: ['x'], target: 'zh-CN' }, new AbortController().signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/provider-failed' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('retries network rejects and classifies exhaustion as network', async () => {
    vi.useFakeTimers()
    let attempts = 0
    vi.stubGlobal('fetch', vi.fn(async () => {
      attempts++
      throw new TypeError('fetch failed')
    }))
    const pending = createGoogleFreeProvider().translate({ segments: ['x'], target: 'zh-CN' }, new AbortController().signal)
    const assertion = expect(pending).rejects.toMatchObject({ code: 'browserPlusTranslate/network' })
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0] + RETRY_DELAYS_MS[1] + RETRY_DELAYS_MS[2])
    await assertion
    expect(attempts).toBe(4)
  })

  it('throws the caller abort without issuing fetch', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const controller = new AbortController()
    controller.abort()
    await expect(createGoogleFreeProvider().translate({ segments: ['x'], target: 'zh-CN' }, controller.signal))
      .rejects.toSatisfy((error: unknown) => (error as DOMException)?.name === 'AbortError')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('deepl provider (mock HTTP)', () => {
  it('posts the batch once with the key header', async () => {
    const calls: FetchCall[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      calls.push({ input, init })
      return jsonResponse(200, deeplBody(['你好', '世界']))
    }))
    const result = await createDeeplProvider('k-test')
      .translate({ segments: ['hello', 'world'], target: 'ZH' }, new AbortController().signal)
    expect(result).toEqual(['你好', '世界'])
    expect(calls).toHaveLength(1)
    expect(String(calls[0]!.input)).toBe(DEEPL_ENDPOINT)
    expect(new Headers(calls[0]!.init!.headers).get('authorization')).toBe('DeepL-Auth-Key k-test')
    expect(JSON.parse(String(calls[0]!.init!.body))).toEqual({ text: ['hello', 'world'], target_lang: 'ZH' })
  })

  it('refuses an empty key as invalid-key before fetching', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    await expect(createDeeplProvider('').translate({ segments: ['x'], target: 'ZH' }, new AbortController().signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/invalid-key' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('classifies 401/403 as invalid-key without retrying', async () => {
    for (const status of [401, 403]) {
      const fetchMock = vi.fn(async () => jsonResponse(status, {}))
      vi.stubGlobal('fetch', fetchMock)
      await expect(createDeeplProvider('k-bad').translate({ segments: ['x'], target: 'ZH' }, new AbortController().signal))
        .rejects.toMatchObject({ code: 'browserPlusTranslate/invalid-key' })
      expect(fetchMock).toHaveBeenCalledTimes(1)
    }
  })

  it('classifies a language-related 400 as language-unsupported', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(400, { message: 'Value for target_lang not supported' })))
    await expect(createDeeplProvider('k').translate({ segments: ['x'], target: 'ZZ' }, new AbortController().signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/language-unsupported' })
  })

  it('classifies 456 quota exhaustion as provider-failed', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(456, { message: 'Quota exceeded' })))
    await expect(createDeeplProvider('k').translate({ segments: ['x'], target: 'ZH' }, new AbortController().signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/provider-failed' })
  })
})

describe('BrowserPlusTranslateService', () => {
  const makeCtx = () => {
    const provided: Array<[string, unknown]> = []
    return { provided, ctx: { reflect: { provide: vi.fn((name: string, instance: unknown) => { provided.push([name, instance]) }) } } }
  }

  it('registers under the wire-namespace service key and exposes the typertRemote binding', () => {
    const lab = makeCtx()
    const service = new BrowserPlusTranslateService(lab.ctx as never)
    expect(lab.provided.map(([name]) => name)).toEqual(['browserPlusTranslate'])
    expect(service.typertRemote).toMatchObject({ serviceKey: 'browserPlusTranslate', namespace: 'browserPlusTranslate' })
  })

  it('carries the @Remote marker on translate (SRC gateway discovery)', () => {
    const lab = makeCtx()
    const service = new BrowserPlusTranslateService(lab.ctx as never)
    const markers = remoteMethods(service)
    expect(markers).toContainEqual({ method: 'translate', invocation: { kind: 'direct' } })
  })

  it('translates through the selected provider and echoes it back', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      const segments = [...url.matchAll(/[?&]q=([^&]*)/g)].map(match => decodeURIComponent(match[1]!.replace(/\+/g, ' ')))
      return jsonResponse(200, gtxBody(segments.map(segment => (segment === 'hello' ? '你好' : '世界'))))
    }))
    const lab = makeCtx()
    const service = new BrowserPlusTranslateService(lab.ctx as never)
    const result = await service.translate(baseRequest(), new AbortController().signal)
    expect(result).toEqual({ translations: ['你好', '世界'], provider: 'google-free' })
  })

  it('rejects oversized batches as batch-invalid (three caps)', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const lab = makeCtx()
    const service = new BrowserPlusTranslateService(lab.ctx as never)
    const signal = new AbortController().signal
    await expect(service.translate(baseRequest({ segments: Array.from({ length: 201 }, () => 'x') }), signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/batch-invalid' })
    await expect(service.translate(baseRequest({ segments: ['x'.repeat(2001)] }), signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/batch-invalid' })
    await expect(service.translate(baseRequest({ segments: Array.from({ length: 100 }, () => 'x'.repeat(200)) }), signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/batch-invalid' })
    await expect(service.translate(baseRequest({ segments: [] }), signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/batch-invalid' })
    await expect(service.translate(baseRequest({ segments: [''] }), signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/batch-invalid' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('surfaces RemoteError instances carrying the owner namespace', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(429, {})))
    vi.useFakeTimers()
    const lab = makeCtx()
    const service = new BrowserPlusTranslateService(lab.ctx as never)
    const pending = service.translate(baseRequest(), new AbortController().signal)
    const assertion = expect(pending).rejects.toBeInstanceOf(RemoteError)
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0] + RETRY_DELAYS_MS[1] + RETRY_DELAYS_MS[2])
    await assertion
  })
})

// ---- T37: Edge authless provider + auto routing ----
import { EDGE_TRANSLATE_ENDPOINT, createAutoRouter, createEdgeProvider, type BrowserPlusTranslateProvider } from '../src/translate/providers.ts'

function edgeBody(translated: readonly string[]): unknown {
  return translated.map(text => ({ detectedLanguage: { language: 'en', score: 1 }, translations: [{ text, to: 'zh-Hans' }] }))
}

describe('bing-free provider (Edge authless, T37)', () => {
  it('POSTs the segment array with an Edge UA and maps translations[0].text by index', async () => {
    const calls: FetchCall[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      calls.push({ input, init })
      return jsonResponse(200, edgeBody(['你好，世界', '非常感谢']))
    }))
    const result = await createEdgeProvider().translate({ segments: ['hello world', 'thank you very much'], target: 'zh-CN' }, new AbortController().signal)
    expect(result).toEqual(['你好，世界', '非常感谢'])
    expect(calls).toHaveLength(1)
    expect(String(calls[0]!.input)).toBe(`${EDGE_TRANSLATE_ENDPOINT}?isEnterpriseClient=false&to=zh-CN`)
    expect((calls[0]!.init!.headers as Record<string, string>)['user-agent']).toMatch(/Edg\//)
    expect(JSON.parse(String(calls[0]!.init!.body))).toEqual(['hello world', 'thank you very much'])
  })

  it('passes an explicit source as from', async () => {
    const calls: FetchCall[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      calls.push({ input })
      return jsonResponse(200, edgeBody(['hi']))
    }))
    await createEdgeProvider().translate({ segments: ['hello'], target: 'fr', source: 'en' }, new AbortController().signal)
    expect(String(calls[0]!.input)).toContain('from=en')
  })

  it('splits at 50 segments per request', async () => {
    const calls: FetchCall[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      calls.push({ input, init })
      const body = JSON.parse(String(init!.body)) as string[]
      return jsonResponse(200, edgeBody(body.map(segment => `译:${segment}`)))
    }))
    const segments = Array.from({ length: 120 }, () => 's')
    const result = await createEdgeProvider().translate({ segments, target: 'zh-CN' }, new AbortController().signal)
    expect(result).toEqual(segments.map(() => '译:s'))
    expect(calls).toHaveLength(3)
    expect(calls.map(call => (JSON.parse(String(call.init!.body)) as string[]).length)).toEqual([50, 50, 20])
  })

  it('classifies 400 as language-unsupported and 403 as provider-failed without retry', async () => {
    for (const [status, code] of [[400, 'language-unsupported'], [403, 'provider-failed']] as const) {
      const fetchMock = vi.fn(async () => jsonResponse(status, {}))
      vi.stubGlobal('fetch', fetchMock)
      await expect(createEdgeProvider().translate({ segments: ['x'], target: 'zh-CN' }, new AbortController().signal))
        .rejects.toMatchObject({ code: `browserPlusTranslate/${code}` })
      expect(fetchMock).toHaveBeenCalledTimes(1)
    }
  })

  it('classifies exhausted 429s as rate-limited (fake-timer ladder)', async () => {
    vi.useFakeTimers()
    let attempts = 0
    vi.stubGlobal('fetch', vi.fn(async () => {
      attempts++
      return jsonResponse(429, {})
    }))
    const pending = createEdgeProvider().translate({ segments: ['x'], target: 'zh-CN' }, new AbortController().signal)
    const assertion = expect(pending).rejects.toMatchObject({ code: 'browserPlusTranslate/rate-limited' })
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0] + RETRY_DELAYS_MS[1] + RETRY_DELAYS_MS[2])
    await assertion
    expect(attempts).toBe(4)
  })

  it('a misaligned answer is provider-failed (no folding)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, edgeBody(['only one']))))
    const fetchMock = vi.fn(async () => jsonResponse(200, edgeBody(['only one'])))
    vi.stubGlobal('fetch', fetchMock)
    await expect(createEdgeProvider().translate({ segments: ['a', 'b'], target: 'zh-CN' }, new AbortController().signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/provider-failed' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('auto router (T37: reachability probe + rotation)', () => {
  const never = () => new AbortController().signal
  it('probes sources in order on first use, caches the reachable order, and translates through the first', async () => {
    const probeCalls: string[] = []
    const google: BrowserPlusTranslateProvider = {
      id: 'google-free',
      translate: async call => {
        probeCalls.push(`google:${call.segments[0]}`)
        if (call.segments[0] === 'hi') return ['hi']
        return call.segments.map(segment => `g(${segment})`)
      },
    }
    const edge: BrowserPlusTranslateProvider = {
      id: 'bing-free',
      translate: async call => { probeCalls.push(`edge:${call.segments[0]}`); return call.segments.map(segment => `e(${segment})`) },
    }
    const router = createAutoRouter({ providers: [google, edge], probeTarget: 'en', cacheMs: 5 * 60_000 })
    const result = await router.translate({ segments: ['hello'], target: 'zh-CN' }, never())
    expect(result).toEqual(['g(hello)'])
    // probe ran once per source with the harmless mini segment, then the real call
    expect(probeCalls).toEqual(['google:hi', 'edge:hi', 'google:hello'])
    // second call reuses the cached order (no further probes)
    probeCalls.length = 0
    await router.translate({ segments: ['again'], target: 'zh-CN' }, never())
    expect(probeCalls).toEqual(['google:again'])
  })

  it('skips an unreachable first source (probe failure) and uses the next', async () => {
    const google: BrowserPlusTranslateProvider = {
      id: 'google-free',
      translate: async () => { throw new Error('unreachable') },
    }
    const edge: BrowserPlusTranslateProvider = {
      id: 'bing-free',
      translate: async call => call.segments.map(segment => `e(${segment})`),
    }
    const router = createAutoRouter({ providers: [google, edge], probeTarget: 'en', cacheMs: 60_000 })
    await expect(router.translate({ segments: ['hello'], target: 'zh-CN' }, never())).resolves.toEqual(['e(hello)'])
  })

  it('rotates to the next source when the active one fails with rate-limited/network mid-translation', async () => {
    let failNext = true
    const google: BrowserPlusTranslateProvider = {
      id: 'google-free',
      translate: async call => {
        if (failNext) { failNext = false; throw Object.assign(new Error('429'), { __bp: true }) }
        return call.segments.map(segment => `g(${segment})`)
      },
    }
    const edge: BrowserPlusTranslateProvider = {
      id: 'bing-free',
      translate: async call => call.segments.map(segment => `e(${segment})`),
    }
    // classify via the same RemoteError code path the real providers use
    const { RemoteError } = await import('@deepseek-ai/dsh-typert-protocol')
    google.translate = async call => {
      if (failNext) {
        failNext = false
        throw new RemoteError('browserPlusTranslate/rate-limited', 'rate limited', { reason: 'test' })
      }
      return call.segments.map(segment => `g(${segment})`)
    }
    const router = createAutoRouter({ providers: [google, edge], probeTarget: 'en', cacheMs: 60_000 })
    await expect(router.translate({ segments: ['hello'], target: 'zh-CN' }, never())).resolves.toEqual(['e(hello)'])
  })

  it('rethrows the last error when every source fails', async () => {
    const { RemoteError } = await import('@deepseek-ai/dsh-typert-protocol')
    const sources: BrowserPlusTranslateProvider[] = [
      { id: 'google-free', translate: async () => { throw new RemoteError('browserPlusTranslate/rate-limited', 'g', { reason: 'test' }) } },
      { id: 'bing-free', translate: async () => { throw new RemoteError('browserPlusTranslate/network', 'e', { reason: 'test' }) } },
    ]
    const router = createAutoRouter({ providers: sources, probeTarget: 'en', cacheMs: 60_000 })
    // probes fail for both -> falls back to trying in order -> both fail
    await expect(router.translate({ segments: ['x'], target: 'zh-CN' }, never()))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/network' })
  })
})

describe('service auto dispatch (T37)', () => {
  it("provider 'auto' routes through the reachability router (google unreachable -> edge serves)", async () => {
    const endpoints: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input)
      endpoints.push(url.includes('translate_a/t') ? 'google' : 'edge')
      if (url.includes('translate_a/t')) return jsonResponse(500, {})
      const body = JSON.parse(String(init!.body)) as string[]
      return jsonResponse(200, edgeBody(body.map(segment => `e(${segment})`)))
    }))
    const service = new BrowserPlusTranslateService({ reflect: { provide: () => {} } } as never)
    const result = await service.translate(baseRequest({ provider: 'auto' as never }), new AbortController().signal)
    expect(result).toEqual({ provider: 'auto', translations: ['e(hello)', 'e(world)'] })
    expect(endpoints[0]).toBe('google') // probe order starts with google
    expect(endpoints).toContain('edge')
  })
})

// ---- T38: DSH-model LLM provider ----
import { createDshLlmProvider, type DshLlmFace } from '../src/translate/providers.ts'

/** Scripted chunk stream face (mirrors the official StreamChunk union shape). */
function llmFace(chunks: readonly unknown[], capture?: unknown[]): DshLlmFace {
  return {
    stream: (options: never) => {
      capture?.push(options)
      return (async function* () { for (const chunk of chunks) yield chunk })() as never
    },
  }
}

describe('dsh-llm provider (T38)', () => {
  const stop = { type: 'finish', reason: { kind: 'stop' } }
  const delta = (text: string) => ({ type: 'text-delta', index: 0, text })

  it('translates a numbered-line batch through one stream call with temperature 0', async () => {
    const captured: unknown[] = []
    const face = llmFace([delta('你好\n世界再见'), stop], captured)
    const provider = createDshLlmProvider(face, 'deepseek-official', 'deepseek-chat')
    const result = await provider.translate({ segments: ['hello', 'goodbye world'], target: 'zh-CN' }, new AbortController().signal)
    expect(result).toEqual(['你好', '世界再见'])
    const options = captured[0] as { provider: string; model: string; system: string; messages: { role: string; content: { type: string; text: string }[] }[]; temperature: number; maxTokens: number }
    expect(options.provider).toBe('deepseek-official')
    expect(options.model).toBe('deepseek-chat')
    expect(options.temperature).toBe(0)
    expect(options.system).toContain('zh-CN')
    const user = options.messages[0]!
    expect(user.role).toBe('user')
    expect(user.content[0]!.text).toBe('1. hello\n2. goodbye world')
    expect(options.maxTokens).toBeGreaterThan(0)
  })

  it('ignores reasoning deltas', async () => {
    const face = llmFace([{ type: 'reasoning-delta', index: 0, text: 'thinking...' }, delta('你好'), stop])
    const provider = createDshLlmProvider(face, 'p', 'm')
    await expect(provider.translate({ segments: ['hello'], target: 'zh-CN' }, new AbortController().signal)).resolves.toEqual(['你好'])
  })

  it('folds a misaligned line count down to aligned halves', async () => {
    const calls: string[] = []
    const face: DshLlmFace = {
      stream: (options: never) => {
        const prompt = (options as { messages: { content: { text: string }[] }[] }).messages[0]!.content[0]!.text
        calls.push(prompt)
        const count = [...prompt.matchAll(/^\d+\./gm)].length
        // Misalign only the very first 4-line call; every later call answers aligned.
        const misalign = calls.length === 1 && count === 4
        const answer = misalign ? '只有一行' : Array.from({ length: count || 1 }, () => '行').join('\n')
        return (async function* () { yield delta(answer); yield stop })() as never
      },
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    await expect(provider.translate({ segments: ['a', 'b', 'c', 'd'], target: 'zh-CN' }, new AbortController().signal)).resolves.toEqual(['行', '行', '行', '行'])
    expect(calls.length).toBeGreaterThan(1)
    expect(calls.slice(1).every(prompt => !/^\d+\. $/u.test(prompt) || prompt.includes('\n'))).toBe(true)
  })

  it('the single-segment un-numbered prompt has no line markers', async () => {
    const captured: unknown[] = []
    const face = llmFace([delta('plain'), stop], captured)
    const provider = createDshLlmProvider(face, 'p', 'm')
    await expect(provider.translate({ segments: ['only'], target: 'zh-CN' }, new AbortController().signal)).resolves.toEqual(['plain'])
    const text = (captured[0] as { messages: { content: { text: string }[] }[] }).messages[0]!.content[0]!.text
    expect(text).not.toMatch(/^\d+\./)
  })

  it('a max-tokens finish folds the batch; at a single segment it is provider-failed', async () => {
    let calls = 0
    const face: DshLlmFace = {
      stream: () => {
        calls += 1
        return (async function* () {
          yield delta('截断的输出')
          yield { type: 'finish', reason: { kind: 'max-tokens' } }
        })() as never
      },
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    await expect(provider.translate({ segments: ['one'], target: 'zh-CN' }, new AbortController().signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/provider-failed' })
    expect(calls).toBe(1)
  })

  it('maps LlmFailure codes onto the six-code taxonomy (rate-limited rides the retry ladder under fake timers)', async () => {
    for (const [code, expected] of [['RATE_LIMIT', 'rate-limited'], ['AUTH', 'invalid-key'], ['QUOTA', 'provider-failed'], ['NO_ADAPTER', 'invalid-key']] as const) {
      vi.useFakeTimers()
      const face = llmFace([{ type: 'finish', reason: { kind: 'error', failure: { code, message: 'x' } } }])
      const provider = createDshLlmProvider(face, 'p', 'm')
      const pending = provider.translate({ segments: ['x'], target: 'zh-CN' }, new AbortController().signal)
      const assertion = expect(pending).rejects.toMatchObject({ code: `browserPlusTranslate/${expected}` })
      await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0] + RETRY_DELAYS_MS[1] + RETRY_DELAYS_MS[2])
      await assertion
      vi.useRealTimers()
    }
  })

  it('an aborted caller signal rethrows as-is', async () => {
    const controller = new AbortController()
    controller.abort()
    const face = llmFace([])
    const provider = createDshLlmProvider(face, 'p', 'm')
    await expect(provider.translate({ segments: ['x'], target: 'zh-CN' }, controller.signal))
      .rejects.toSatisfy((error: unknown) => (error as DOMException)?.name === 'AbortError')
  })
})

describe('service dsh-llm dispatch (T38)', () => {
  it("provider 'dsh-llm' without a model fails fast as invalid-key", async () => {
    const service = new BrowserPlusTranslateService({ reflect: { provide: () => {} } } as never)
    await expect(service.translate(baseRequest({ provider: 'dsh-llm' as never, llmModel: '' }), new AbortController().signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/invalid-key' })
  })
})

// ---- Stage-4 must-fix 1: request timeout wiring ----
import { mergeRequestSignal } from '../src/translate/providers.ts'

describe('request timeout wiring (stage-4 must-fix 1)', () => {
  it('mergeRequestSignal aborts on the timeout span (real 20ms timer)', async () => {
    const merged = mergeRequestSignal(new AbortController().signal, 20)
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, 500)
      merged.addEventListener('abort', () => { clearTimeout(timer); resolve(null) }, { once: true })
      void reject
    })
    expect(merged.aborted).toBe(true)
  })

  it('passes an already-aborted caller signal through untouched', () => {
    const controller = new AbortController()
    controller.abort()
    const merged = mergeRequestSignal(controller.signal, 20)
    expect(merged).toBe(controller.signal)
  })

  it('every provider fetch carries a merged (timeout-bound) signal, not the raw caller signal', async () => {
    const caller = new AbortController().signal
    const captured: (AbortSignal | null | undefined)[] = []
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      captured.push(init?.signal)
      const url = String(input)
      if (url.includes('translate_a/t')) {
        const segments = [...url.matchAll(/[?&]q=([^&]*)/g)].map(match => decodeURIComponent(match[1]!.replace(/\+/g, ' ')))
        return jsonResponse(200, segments.map(segment => [`t:${segment}`, 'en']))
      }
      if (url.includes('edge.microsoft.com')) {
        const body = JSON.parse(String(init!.body)) as string[]
        return jsonResponse(200, edgeBody(body.map(segment => `t:${segment}`)))
      }
      return jsonResponse(200, deeplBody(['t']))
    })
    vi.stubGlobal('fetch', fetchMock)
    await createGoogleFreeProvider().translate({ segments: ['g'], target: 'zh-CN' }, caller)
    await createEdgeProvider().translate({ segments: ['e'], target: 'zh-CN' }, caller)
    await createDeeplProvider('k').translate({ segments: ['d'], target: 'zh-CN' }, caller)
    expect(captured).toHaveLength(3)
    for (const signal of captured) {
      expect(signal).toBeInstanceOf(AbortSignal)
      expect(signal).not.toBe(caller)
    }
  })

  it('a never-settling fetch settles as network when the merged signal aborts (20ms caller leg)', async () => {
    // The fetch itself never resolves; only signal propagation can end it. The
    // caller leg (20ms real timer) proves the same wiring the fixed timeout
    // leg uses — the merged signal flows into the fetch and its abort
    // classifies as network instead of hanging the batch.
    vi.stubGlobal('fetch', vi.fn((_input: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      const signal: AbortSignal | null | undefined = init?.signal
      signal?.addEventListener('abort', () => reject(new DOMException('The operation was aborted due to timeout', 'TimeoutError')), { once: true })
    })))
    const pending = createGoogleFreeProvider().translate({ segments: ['x'], target: 'zh-CN' }, AbortSignal.timeout(20))
    await expect(pending).rejects.toMatchObject({ code: 'browserPlusTranslate/network' })
  })
})

// ---- Stage-4 must-fix 2: single-segment LLM answers stay whole ----
describe('dsh-llm single-segment whole-answer contract (stage-4 must-fix 2)', () => {
  it('a model answer with extra newlines is ONE translation element, never split or dropped', async () => {
    const stop = { type: 'finish', reason: { kind: 'stop' } }
    const face = llmFace([{ type: 'text-delta', index: 0, text: '第一行\n被换行的第二行' }, stop])
    const provider = createDshLlmProvider(face, 'p', 'm')
    const result = await provider.translate({ segments: ['a multiline answer'], target: 'zh-CN' }, new AbortController().signal)
    expect(result).toEqual(['第一行\n被换行的第二行'])
  })

  it('folded singles concatenate without cross-segment line shifts', async () => {
    // Script (sequential halves): [a,b,c,d] misaligns -> [a,b] misaligns ->
    // single a answers with an embedded newline, single b plain -> [c,d] aligns.
    const script: readonly ((count: number) => string)[] = [
      () => '只有一行',
      () => '两段却一行',
      () => '半一\n续行',
      () => '半二',
      () => '丙\n丁',
    ]
    let phase = 0
    const face: DshLlmFace = {
      stream: (options: never) => {
        const prompt = (options as { messages: { content: { text: string }[] }[] }).messages[0]!.content[0]!.text
        const count = [...prompt.matchAll(/^\d+\./gm)].length
        const answer = script[Math.min(phase, script.length - 1)]!(count)
        phase += 1
        return (async function* () { yield { type: 'text-delta', index: 0, text: answer }; yield { type: 'finish', reason: { kind: 'stop' } } })() as never
      },
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    const result = await provider.translate({ segments: ['a', 'b', 'c', 'd'], target: 'zh-CN' }, new AbortController().signal)
    expect(result).toEqual(['半一\n续行', '半二', '丙', '丁'])
    expect(phase).toBe(5)
  })
})

// ---- Stage-4 suggestion 4: service dsh-llm positive dispatch ----
describe('service dsh-llm positive dispatch (stage-4 suggestion 4)', () => {
  it("splits llmModel 'p/m' and reaches the llm face with provider p, model m", async () => {
    const captured: unknown[] = []
    const face: DshLlmFace = {
      stream: (options: never) => {
        captured.push(options)
        return (async function* () {
          yield { type: 'text-delta', index: 0, text: '你好\n世界' }
          yield { type: 'finish', reason: { kind: 'stop' } }
        })() as never
      },
    }
    const service = new BrowserPlusTranslateService({ reflect: { provide: () => {} } } as never, face)
    const result = await service.translate(baseRequest({ provider: 'dsh-llm' as never, llmModel: 'p/m' }), new AbortController().signal)
    expect(result).toEqual({ provider: 'dsh-llm', translations: ['你好', '世界'] })
    expect(captured).toHaveLength(1)
    expect((captured[0] as { provider: string; model: string }).provider).toBe('p')
    expect((captured[0] as { provider: string; model: string }).model).toBe('m')
  })

  it('a missing llm face fails fast as invalid-key', async () => {
    const service = new BrowserPlusTranslateService({ reflect: { provide: () => {} } } as never, undefined)
    await expect(service.translate(baseRequest({ provider: 'dsh-llm' as never, llmModel: 'p/m' }), new AbortController().signal))
      .rejects.toMatchObject({ code: 'browserPlusTranslate/invalid-key' })
  })
})

// ---- T47: LLM batch pipeline (sequence-matched strip / fold-once / per-segment / timeout / maxTokens / batching) ----
import { LLM_BATCH_TIMEOUT_MS } from '../src/translate/providers.ts'

describe('dsh-llm T47 batch pipeline', () => {
  const stop = { type: 'finish', reason: { kind: 'stop' } }
  const delta = (text: string) => ({ type: 'text-delta', index: 0, text })
  const scripted = (answerFor: (prompt: string, count: number) => string | undefined, capture?: { prompts: string[]; systems: string[]; maxTokens: number[] }) => {
    const seen: { calls: number } = { calls: 0 }
    const face: DshLlmFace = {
      stream: (options: never) => {
        const o = options as { messages: { content: { text: string }[] }[]; system: string; maxTokens: number }
        capture?.prompts.push(o.messages[0]!.content[0]!.text)
        capture?.systems.push(o.system)
        capture?.maxTokens.push(o.maxTokens)
        seen.calls += 1
        const count = [...o.messages[0]!.content[0]!.text.matchAll(/^\s*\*{0,2}\d+\*{0,2}[.．、)）]/gmu)].length
        const answer = answerFor(o.messages[0]!.content[0]!.text, count) ?? '行'.repeat(0)
        return (async function* () { yield delta(answer); yield stop })() as never
      },
    }
    return { face, seen }
  }
  const numberedCount = (prompt: string): number => [...prompt.matchAll(/^\s*\*{0,2}\d+\*{0,2}[.．、)）]/gmu)].length

  it('strips sequence-matched leading indices (half-width, full-width, markdown bold variants)', async () => {
    const face: DshLlmFace = {
      stream: () => (async function* () { yield delta('**1.** 你好\n２．世界'); yield stop })() as never,
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    await expect(provider.translate({ segments: ['hello', 'world'], target: 'zh-CN' }, new AbortController().signal)).resolves.toEqual(['你好', '世界'])
  })

  it('keeps a digit-leading translation whose index does not match the expected ordinal (numbered batch, row 2 legitimately starts "3.")', async () => {
    const face: DshLlmFace = {
      stream: () => (async function* () { yield delta('1. 你好\n3. 下载工具'); yield stop })() as never,
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    await expect(provider.translate({ segments: ['hello', 'download tool'], target: 'zh-CN' }, new AbortController().signal)).resolves.toEqual(['你好', '3. 下载工具'])
  })

  it('splits stream batches at 10 segments and 2000 characters (25 segments -> 3 calls)', async () => {
    const sizes: number[] = []
    const face: DshLlmFace = {
      stream: (options: never) => {
        const o = options as { messages: { content: { text: string }[] }[] }
        const prompt = o.messages[0]!.content[0]!.text
        sizes.push(numberedCount(prompt))
        const n = numberedCount(prompt)
        return (async function* () { yield delta(Array.from({ length: n }, () => '行').join('\n')); yield stop })() as never
      },
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    const segments = Array.from({ length: 25 }, (_, i) => `seg${String(i)}`)
    await expect(provider.translate({ segments, target: 'zh-CN' }, new AbortController().signal)).resolves.toEqual(Array.from({ length: 25 }, () => '行'))
    expect(sizes).toEqual([10, 10, 5])
  })

  it('the 2000-character cap splits on its own leg (3 segments of 900 -> [2, 1], far under the segment cap)', async () => {
    const sizes: number[] = []
    const face: DshLlmFace = {
      stream: (options: never) => {
        const o = options as { messages: { content: { text: string }[] }[] }
        const prompt = o.messages[0]!.content[0]!.text
        sizes.push(numberedCount(prompt))
        const n = numberedCount(prompt)
        // the trailing single rides the un-numbered path, so echo one line for it too
        return (async function* () { yield delta(Array.from({ length: n === 0 ? 1 : n }, () => '行').join('\n')); yield stop })() as never
      },
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    const segments = ['a'.repeat(900), 'b'.repeat(900), 'c'.repeat(900)]
    await expect(provider.translate({ segments, target: 'zh-CN' }, new AbortController().signal)).resolves.toEqual(['行', '行', '行'])
    // the third segment started its own batch: an un-numbered single (count 0)
    expect(sizes).toEqual([2, 0])
  })

  it('maxTokens clamps to [1024, chars*3, 4096]', async () => {
    const captured: number[] = []
    const face: DshLlmFace = {
      stream: (options: never) => {
        const o = options as { maxTokens: number; messages: { content: { text: string }[] }[] }
        captured.push(o.maxTokens)
        const n = numberedCount(o.messages[0]!.content[0]!.text)
        return (async function* () { yield delta(Array.from({ length: n }, () => '行').join('\n')); yield stop })() as never
      },
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    await provider.translate({ segments: ['x'.repeat(100)], target: 'zh-CN' }, new AbortController().signal) // single: chars=~110 prompt body? body is raw segment
    await provider.translate({ segments: ['y'.repeat(700)], target: 'zh-CN' }, new AbortController().signal)
    await provider.translate({ segments: ['z'.repeat(2000)], target: 'zh-CN' }, new AbortController().signal)
    // bodies are raw segments (un-numbered single): 100->1024 (300<1024), 700->2100, 2000->4096
    expect(captured[0]).toBe(1024)
    expect(captured[1]).toBe(2100)
    expect(captured[2]).toBe(4096)
  })

  it('folds at most once then falls back to un-numbered per-segment calls', async () => {
    const prompts: string[] = []
    const face: DshLlmFace = {
      stream: (options: never) => {
        const o = options as { messages: { content: { text: string }[] }[] }
        const prompt = o.messages[0]!.content[0]!.text
        prompts.push(prompt)
        const n = numberedCount(prompt)
        const answer = (() => {
          if (n >= 2) return '只有一行' // whole batch or a half: misaligned single line
          return prompt // un-numbered single: echo the segment
        })()
        return (async function* () { yield delta(answer); yield stop })() as never
      },
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    const result = await provider.translate({ segments: ['a1', 'b2', 'c3', 'd4'], target: 'zh-CN' }, new AbortController().signal)
    expect(result).toEqual(['a1', 'b2', 'c3', 'd4'])
    // 1 whole batch + 2 halves + 4 singles = 7 calls; the singles carry no leading index
    expect(prompts).toHaveLength(7)
    const singles = prompts.filter(prompt => numberedCount(prompt) === 0)
    expect(singles).toEqual(['a1', 'b2', 'c3', 'd4'])
  })

  it('single-segment calls use a system prompt without numbered-line wording', async () => {
    const systems: string[] = []
    const face: DshLlmFace = {
      stream: (options: never) => {
        const o = options as { system: string; messages: { content: { text: string }[] }[] }
        systems.push(o.system)
        const n = numberedCount(o.messages[0]!.content[0]!.text)
        return (async function* () { yield delta(Array.from({ length: n }, () => '行').join('\n') || '行'); yield stop })() as never
      },
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    await provider.translate({ segments: ['only'], target: 'zh-CN' }, new AbortController().signal)
    expect(systems[0]).not.toContain('numbered')
    expect(systems[0]).toContain('zh-CN')
  })

  it('batch timeout is 120s; stream carries a merged signal and abort settles as network without retries', async () => {
    expect(LLM_BATCH_TIMEOUT_MS).toBe(120000)
    const signals: Array<AbortSignal | undefined> = []
    const face: DshLlmFace = {
      stream: (options: never) => {
        const o = options as { signal?: AbortSignal }
        signals.push(o.signal)
        const s = o.signal
        return (async function* () {
          await new Promise((resolve, reject) => {
            const fail = (): void => reject(new DOMException('The operation was aborted due to timeout', 'TimeoutError'))
            if (s === undefined) { setTimeout(resolve, 10); return }
            if (s.aborted) { fail(); return }
            s.addEventListener('abort', fail, { once: true })
          }) as never
        })() as never
      },
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    const controller = new AbortController()
    setTimeout(() => { controller.abort() }, 20)
    await expect(provider.translate({ segments: ['x'], target: 'zh-CN' }, controller.signal)).rejects.toMatchObject({ code: 'browserPlusTranslate/network' })
    // the stream saw a merged signal (timeout-bound), never the raw caller signal
    expect(signals[0]).toBeInstanceOf(AbortSignal)
    expect(signals[0]).not.toBe(controller.signal)
  })

  it('a host-converted abort finish (kind aborted, code UNKNOWN — the 120s cap shape) classifies network and rides the ladder', async () => {
    // The real LlmRuntime converts a signal abort into a terminal finish chunk
    // (adapter-failure normalizes a bare AbortError to UNKNOWN), so the raw
    // iterator throw above is the transport path while THIS is the deployed
    // one: misclassifying it provider-failed would skip the ladder AND trip
    // the misalignment fold.
    vi.useFakeTimers()
    const abortFinish = { type: 'finish', reason: { kind: 'aborted', failure: { code: 'UNKNOWN', message: 'The operation was aborted' } } }
    let calls = 0
    const face: DshLlmFace = {
      stream: () => {
        calls += 1
        return (async function* () {
          yield delta('行')
          yield (calls < 4 ? abortFinish : stop) as never
        })() as never
      },
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    const pending = provider.translate({ segments: ['x'], target: 'zh-CN' }, new AbortController().signal)
    const expectation = expect(pending).resolves.toEqual(['行'])
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0]! + RETRY_DELAYS_MS[1]! + RETRY_DELAYS_MS[2]!)
    await expectation
    expect(calls).toBe(4) // 1 attempt + 3 ladder retries, never a fold
    vi.useRealTimers()
  })

  it('preserves order with concurrency 2 when the first batch resolves last', async () => {
    const batches: Array<{ resolve: (value: string) => void }> = []
    const face: DshLlmFace = {
      stream: (options: never) => {
        const o = options as { messages: { content: { text: string }[] }[] }
        const n = numberedCount(o.messages[0]!.content[0]!.text)
        if (n === 10) {
          return (async function* () {
            const answer = await new Promise<string>(resolve => { batches.push({ resolve }) })
            yield delta(answer); yield stop
          })() as never
        }
        const m = n === 0 ? 1 : n
        return (async function* () { yield delta(Array.from({ length: m }, (_, i) => `快${String(i)}`).join('\n')); yield stop })() as never
      },
    }
    const provider = createDshLlmProvider(face, 'p', 'm')
    const pending = provider.translate({ segments: Array.from({ length: 15 }, (_, i) => `s${String(i)}`), target: 'zh-CN' }, new AbortController().signal)
    await new Promise(resolve => setTimeout(resolve, 10))
    for (const batch of batches) batch.resolve(Array.from({ length: 10 }, (_, i) => `慢${String(i)}`).join('\n'))
    const result = await pending
    expect(result.slice(0, 10)).toEqual(Array.from({ length: 10 }, (_, i) => `慢${String(i)}`))
    expect(result.slice(10)).toEqual(Array.from({ length: 5 }, (_, i) => `快${String(i)}`))
  })
})
