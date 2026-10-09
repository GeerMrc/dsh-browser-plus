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
