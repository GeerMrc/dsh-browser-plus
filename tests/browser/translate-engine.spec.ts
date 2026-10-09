// T31 engine orchestration: install → paginated extract → remote translate →
// apply, with progress, abort, busy-guard, and face-unavailable degradation.
// The fake channel runs the real page script through indirect eval against the
// same happy-dom document, so DOM assertions are end-to-end for the client side.
import { describe, expect, it, vi } from 'vitest'
import { BROWSER_PLUS_PAGE_SCRIPT, BROWSER_PLUS_TR_GLOBAL } from '../../src/client/translate/page-script.ts'
import { BrowserPlusTranslateEngine, ENGINE_PAGE_SEGMENTS, type BrowserPlusTranslateFaceLike } from '../../src/client/translate/engine.ts'

interface PageApi {
  extract(limit: number): { nodes: readonly unknown[]; done: boolean }
}

const windowApi = (): PageApi => (window as unknown as Record<string, PageApi>)[BROWSER_PLUS_TR_GLOBAL]

const channel = () => ({
  runInPage: async (code: string): Promise<unknown> => (0, eval)(code),
  insertCss: vi.fn(async (css: string) => css.length.toString()),
})

const settings = { target: 'zh-CN', provider: 'google-free' as const }

const faceWith = (behavior: (request: { segments: readonly string[] }) => Promise<{ ok: true; value: { translations: readonly string[]; provider: 'google-free' } } | { ok: false; error: { code: string; message: string } }>): BrowserPlusTranslateFaceLike => ({
  translate: behavior,
})

const fill = (count: number): void => {
  document.body.innerHTML = Array.from({ length: count }, (_, index) => `<p>segment ${String(index)}</p>`).join('')
}

describe('BrowserPlusTranslateEngine (fulltext)', () => {
  it('translates the whole document through the remote face', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(3)
    const translate = vi.fn(async (request: { segments: readonly string[] }) => ({
      ok: true as const,
      value: { translations: request.segments.map(segment => `zh(${segment})`), provider: 'google-free' as const },
    }))
    const engine = new BrowserPlusTranslateEngine(channel(), () => faceWith(translate))
    const progress: { done: number; total: number | undefined }[] = []
    const result = await engine.run('fulltext', settings, { onProgress: value => { progress.push(value) } })
    expect(result).toEqual({ ok: true, segments: 3 })
    expect(translate).toHaveBeenCalledTimes(1)
    expect(document.body.children[0]!.textContent).toBe('zh(segment 0)')
    expect(progress.at(-1)).toEqual({ done: 3, total: 3 })
  })

  it('batches at the engine page size below the host cap', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(ENGINE_PAGE_SEGMENTS + 5)
    const translate = vi.fn(async (request: { segments: readonly string[] }) => ({
      ok: true as const,
      value: { translations: request.segments.map(segment => `t:${segment}`), provider: 'google-free' as const },
    }))
    const engine = new BrowserPlusTranslateEngine(channel(), () => faceWith(translate))
    const result = await engine.run('fulltext', settings)
    expect(result).toEqual({ ok: true, segments: ENGINE_PAGE_SEGMENTS + 5 })
    expect(translate).toHaveBeenCalledTimes(2)
    expect(translate.mock.calls[0]![0].segments).toHaveLength(ENGINE_PAGE_SEGMENTS)
    expect(translate.mock.calls[1]![0].segments).toHaveLength(5)
  })

  it('reinstalls the page script so repeated runs re-extract from scratch', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(2)
    const translate = vi.fn(async (request: { segments: readonly string[] }) => ({
      ok: true as const,
      value: { translations: request.segments.map(() => 'X'), provider: 'google-free' as const },
    }))
    const engine = new BrowserPlusTranslateEngine(channel(), () => faceWith(translate))
    await engine.run('fulltext', settings)
    const result = await engine.run('fulltext', settings)
    expect(result).toEqual({ ok: true, segments: 2 })
    expect(document.body.children[0]!.textContent).toBe('X')
  })

  it('surfaces face errors and clears the busy flag', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(2)
    let failures = 0
    const engine = new BrowserPlusTranslateEngine(channel(), () => ({
      translate: async () => {
        if (failures++ === 0) return { ok: false as const, error: { code: 'browserPlusTranslate/rate-limited', message: '429' } }
        return { ok: true as const, value: { translations: ['好'], provider: 'google-free' as const } }
      },
    }))
    const failed = await engine.run('fulltext', settings)
    expect(failed).toEqual({ ok: false, error: { code: 'browserPlusTranslate/rate-limited', message: '429' } })
    const recovered = await engine.run('fulltext', settings)
    expect(recovered.ok).toBe(true)
  })

  it('refuses concurrent runs with engine-busy', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(1)
    let release: (() => void) | undefined
    const gate = new Promise<void>(resolve => { release = resolve })
    const engine = new BrowserPlusTranslateEngine(channel(), () => ({
      translate: async () => { await gate; return { ok: true as const, value: { translations: ['好'], provider: 'google-free' as const } } },
    }))
    const first = engine.run('fulltext', settings)
    const second = await engine.run('fulltext', settings)
    expect(second).toEqual({ ok: false, error: { code: 'browserPlusTranslate/engine-busy', message: expect.any(String) } })
    release!()
    expect((await first).ok).toBe(true)
  })

  it('degrades with engine-unavailable when the remote face is missing', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(1)
    const engine = new BrowserPlusTranslateEngine(channel(), () => undefined)
    const result = await engine.run('fulltext', settings)
    expect(result).toEqual({ ok: false, error: { code: 'browserPlusTranslate/engine-unavailable', message: expect.any(String) } })
  })

  it('returns gateway/cancelled for an aborted signal', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(1)
    const controller = new AbortController()
    controller.abort()
    const engine = new BrowserPlusTranslateEngine(channel(), () => faceWith(async request => ({
      ok: true as const, value: { translations: request.segments.map(() => '好'), provider: 'google-free' as const },
    })))
    const result = await engine.run('fulltext', settings, {}, controller.signal)
    expect(result).toEqual({ ok: false, error: { code: 'gateway/cancelled', message: expect.any(String) }, applied: 0 })
  })

  it('a mid-run cancel reports how many segments were already applied', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(ENGINE_PAGE_SEGMENTS + 2)
    const controller = new AbortController()
    let calls = 0
    const engine = new BrowserPlusTranslateEngine(channel(), () => ({
      translate: (request, signal) => {
        calls += 1
        if (calls === 1) {
          return Promise.resolve({ ok: true as const, value: { translations: request.segments.map(() => '译'), provider: 'google-free' as const } })
        }
        return new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => { reject(new Error('aborted')) }, { once: true })
        }) as never
      },
    }) as BrowserPlusTranslateFaceLike)
    const pending = engine.run('fulltext', settings, {}, controller.signal)
    await new Promise(resolve => setTimeout(resolve, 0)) // page 1 applied; the run parks on face call 2
    controller.abort()
    const result = await pending
    expect(result).toEqual({ ok: false, error: { code: 'gateway/cancelled', message: expect.any(String) }, applied: ENGINE_PAGE_SEGMENTS })
  })

  it('restores originals through the page api', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(2)
    const engine = new BrowserPlusTranslateEngine(channel(), () => faceWith(async request => ({
      ok: true as const, value: { translations: request.segments.map(() => '译'), provider: 'google-free' as const },
    })))
    await engine.run('fulltext', settings)
    expect(document.body.children[0]!.textContent).toBe('译')
    const restored = await engine.restore()
    expect(restored.restored).toBe(2)
    expect(document.body.children[0]!.textContent).toBe('segment 0')
  })

  it('keeps the engine page size below the host batch cap', () => {
    expect(ENGINE_PAGE_SEGMENTS).toBeLessThan(200)
    expect(ENGINE_PAGE_SEGMENTS).toBeGreaterThan(0)
  })

  it('install is idempotent: api object replaced, old cursor discarded', () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(1)
    expect(windowApi().extract(10).done).toBe(true)
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    expect(windowApi().extract(10).done).toBe(true)
  })
})

describe('bilingual mode + migration (T32, X2-D1)', () => {
  it('runs bilingual: stylesheet injected, spans inserted, originals intact', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(2)
    const ch = channel()
    const engine = new BrowserPlusTranslateEngine(ch, () => faceWith(async request => ({
      ok: true as const, value: { translations: request.segments.map(segment => `zh(${segment})`), provider: 'google-free' as const },
    })))
    const result = await engine.run('bilingual', settings)
    expect(result).toEqual({ ok: true, segments: 2 })
    expect(ch.insertCss).toHaveBeenCalledWith(expect.stringContaining('[data-bp-tr]'))
    expect(ch.insertCss).toHaveBeenCalledWith(expect.stringContaining('data-bp-tr-collapsed'))
    const paragraph = document.body.children[0] as HTMLParagraphElement
    expect(paragraph.childNodes[0]!.nodeValue).toBe('segment 0')
    expect(document.querySelectorAll('[data-bp-tr]').length).toBe(2)
  })

  it('migrate reuses cached translations without calling the face again', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(2)
    const translate = vi.fn(async (request: { segments: readonly string[] }) => ({
      ok: true as const,
      value: { translations: request.segments.map(segment => `t:${segment}`), provider: 'google-free' as const },
    }))
    const ch = channel()
    const engine = new BrowserPlusTranslateEngine(ch, () => faceWith(translate))
    await engine.run('fulltext', settings)
    expect(translate).toHaveBeenCalledTimes(1)
    const migrated = await engine.migrate('bilingual')
    expect(migrated).toEqual({ migrated: 2, mode: 'bilingual' })
    expect(translate).toHaveBeenCalledTimes(1)
    expect(document.querySelectorAll('[data-bp-tr]').length).toBe(2)
    expect((document.body.children[0] as HTMLParagraphElement).childNodes[0]!.nodeValue).toBe('segment 0')
    const back = await engine.migrate('fulltext')
    expect(back).toEqual({ migrated: 2, mode: 'fulltext' })
    expect(translate).toHaveBeenCalledTimes(1)
    expect((document.body.children[0] as HTMLParagraphElement).textContent).toBe('t:segment 0')
  })
})

describe('D-5 (stage-5): mode crosses into page code strings only as an escaped literal', () => {
  it('a hostile mode string never breaks out of the apply call', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(1)
    const hostile = "x'); evil(); ('"
    const ch = channel()
    const engine = new BrowserPlusTranslateEngine(ch, () => faceWith(async request => ({
      ok: true as const, value: { translations: request.segments.map(() => '好'), provider: 'google-free' as const },
    })))
    const result = await engine.run(hostile as never, settings)
    expect(result.ok).toBe(true)
    // the hostile mode crossed as an inert string literal: the page script's
    // mode whitelist skipped it — no replacement, no injected span, no escape
    expect(document.body.children[0]!.textContent).toBe('segment 0')
    expect(document.querySelectorAll('[data-bp-tr]').length).toBe(0)
  })
})

describe('per-provider conditional request fields (stage-5 D-8)', () => {
  it('deeplKey rides only deepl requests; llmModel rides only dsh-llm requests', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(2)
    for (const [provider, extra, absent] of [
      ['deepl', 'deeplKey', 'llmModel'],
      ['dsh-llm', 'llmModel', 'deeplKey'],
    ] as const) {
      const calls: Record<string, unknown>[] = []
      const engine = new BrowserPlusTranslateEngine(channel(), () => ({
        translate: async (request: { segments: readonly string[] }) => {
          calls.push(request as unknown as Record<string, unknown>)
          return { ok: true as const, value: { translations: request.segments.map(() => '好'), provider: 'google-free' as const } }
        },
      }))
      await engine.run('fulltext', { target: 'zh-CN', provider, deeplKey: 'k-1', llmModel: 'p/m' } as never)
      expect(calls).toHaveLength(1)
      expect(calls[0]![extra]).toBeDefined()
      expect(calls[0]![absent]).toBeUndefined()
    }
  })

  it('auto/free requests carry neither key field', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(1)
    const calls: Record<string, unknown>[] = []
    const engine = new BrowserPlusTranslateEngine(channel(), () => ({
      translate: async (request: { segments: readonly string[] }) => {
        calls.push(request as unknown as Record<string, unknown>)
        return { ok: true as const, value: { translations: request.segments.map(() => '好'), provider: 'google-free' as const } }
      },
    }))
    await engine.run('fulltext', { target: 'zh-CN', provider: 'auto', deeplKey: 'k-1', llmModel: 'p/m' } as never)
    expect(calls[0]!.deeplKey).toBeUndefined()
    expect(calls[0]!.llmModel).toBeUndefined()
  })
})

describe('engine page size per provider (T47)', () => {
  it('dsh-llm pages at 10 segments with progressive apply; other providers stay at 60', async () => {
    for (const [provider, pageSize] of [['dsh-llm', 10], ['google-free', 60]] as const) {
      document.body.innerHTML = ''
      ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
      fill(25)
      const calls: number[] = []
      const engine = new BrowserPlusTranslateEngine(channel(), () => ({
        translate: async (request: { segments: readonly string[] }) => {
          calls.push(request.segments.length)
          return { ok: true as const, value: { translations: request.segments.map(() => '好'), provider: 'google-free' as const } }
        },
      }))
      const result = await engine.run('fulltext', { target: 'zh-CN', provider } as never)
      expect(result).toEqual({ ok: true, segments: 25 })
      // dsh-llm pages at exactly 10; a 25-segment document under google-free
      // fits one 60-cap page so the single face call carries all 25.
      expect(calls[0]).toBe(provider === 'dsh-llm' ? 10 : 25)
      expect(calls.reduce((sum, n) => sum + n, 0)).toBe(25)
    }
  })
})
