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
    const result = await engine.runFulltext(settings, { onProgress: value => { progress.push(value) } })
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
    const result = await engine.runFulltext(settings)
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
    await engine.runFulltext(settings)
    const result = await engine.runFulltext(settings)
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
    const failed = await engine.runFulltext(settings)
    expect(failed).toEqual({ ok: false, error: { code: 'browserPlusTranslate/rate-limited', message: '429' } })
    const recovered = await engine.runFulltext(settings)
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
    const first = engine.runFulltext(settings)
    const second = await engine.runFulltext(settings)
    expect(second).toEqual({ ok: false, error: { code: 'browserPlusTranslate/engine-busy', message: expect.any(String) } })
    release!()
    expect((await first).ok).toBe(true)
  })

  it('degrades with engine-unavailable when the remote face is missing', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(1)
    const engine = new BrowserPlusTranslateEngine(channel(), () => undefined)
    const result = await engine.runFulltext(settings)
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
    const result = await engine.runFulltext(settings, {}, controller.signal)
    expect(result).toEqual({ ok: false, error: { code: 'gateway/cancelled', message: expect.any(String) } })
  })

  it('restores originals through the page api', async () => {
    document.body.innerHTML = ''
    ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
    fill(2)
    const engine = new BrowserPlusTranslateEngine(channel(), () => faceWith(async request => ({
      ok: true as const, value: { translations: request.segments.map(() => '译'), provider: 'google-free' as const },
    })))
    await engine.runFulltext(settings)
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
