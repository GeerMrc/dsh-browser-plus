/** Client-side translation orchestration (T31 fulltext; T32 extends with
 * bilingual modes): install the page script, walk it in engine-sized pages,
 * translate each page through the Remote face, and apply the results back. */
import type { BrowserPlusPageChannel } from '../browser/frame.ts'
import type { BrowserPlusTranslateOutcome } from '../remote-translate.ts'
import { BROWSER_PLUS_PAGE_SCRIPT } from './page-script.ts'

/** The engine-facing translate face (the gate serves the full one). */
export interface BrowserPlusTranslateFaceLike {
  translate(request: BrowserPlusTranslateRequestLike, signal?: AbortSignal): Promise<BrowserPlusTranslateOutcome>
}

/** The per-call settings slice the engine sends with every batch. */
export interface BrowserPlusTranslateRequestLike {
  readonly segments: readonly string[]
  readonly target: string
  readonly source?: string
  readonly provider: 'google-free' | 'deepl' | 'bing-free' | 'dsh-llm' | 'auto'
  readonly deeplKey?: string
  readonly llmModel?: string
}

/** Client-read settings consumed per run (T34 keeps them live). */
export interface BrowserPlusTranslateSettings {
  readonly target: string
  readonly source?: string
  readonly provider: 'google-free' | 'deepl' | 'bing-free' | 'dsh-llm' | 'auto'
  readonly deeplKey?: string
  readonly llmModel?: string
}

/** One engine failure, classified by code. */
export interface BrowserPlusTranslateEngineError {
  readonly code: string
  readonly message: string
}

/** A full run's outcome. */
/** Cancelled runs carry `applied` — how many segments already reached the document. */
export type BrowserPlusTranslateRunResult =
  | { readonly ok: true; readonly segments: number }
  | { readonly ok: false; readonly error: BrowserPlusTranslateEngineError; readonly applied?: number }

/** Engine page size; strictly below the host batch cap of 200 segments. */
export const ENGINE_PAGE_SEGMENTS = 60
/** LLM pages are small so translations surface progressively (T47 community norm). */
export const LLM_ENGINE_PAGE_SEGMENTS = 10

/** Translation layout modes the engine applies. */
export type BrowserPlusTranslateMode = 'fulltext' | 'bilingual'

/**
 * Guest stylesheet for bilingual layout (T32): inline-block pairing next to
 * the original plus the collapsible style hook (the hook ships; interactive
 * collapsing arrives with a later phase).
 */
export const BROWSER_PLUS_BILINGUAL_CSS = [
  '[data-bp-tr] { display: inline-block; margin-left: 4px; }',
  '[data-bp-tr][data-bp-tr-collapsed] { display: none; }',
].join(' ')

/** Progress observations during a run. */
export interface BrowserPlusTranslateEngineCallbacks {
  onProgress?(progress: { readonly done: number; readonly total: number | undefined }): void
}

/**
 * One tab's translation engine. Owns the busy guard; the page channel and the
 * face getter are injected so specs and carriers stay swappable.
 */
export class BrowserPlusTranslateEngine {
  private running = false

  /**
   * @param channel - the carrier's in-page execution surface.
   * @param face - live face getter (undefined while the Remote is unavailable).
   */
  constructor(private readonly channel: BrowserPlusPageChannel,
    private readonly face: () => BrowserPlusTranslateFaceLike | undefined) {}

  /**
   * Translate the whole document in the requested layout mode.
   * @param mode - fulltext replaces text in place; bilingual keeps originals
   * and inserts paired translation spans (stylesheet injected first).
   * @param settings - language pair and provider selection for this run.
   * @param callbacks - progress observation.
   * @param signal - cancellation between pages and inside the remote call.
   * @returns the applied segment count, or the classified failure.
   */
  async run(mode: BrowserPlusTranslateMode, settings: BrowserPlusTranslateSettings, callbacks: BrowserPlusTranslateEngineCallbacks = {}, signal?: AbortSignal): Promise<BrowserPlusTranslateRunResult> {
    if (this.running) {
      return { ok: false, error: { code: 'browserPlusTranslate/engine-busy', message: 'a translation run is already in progress' } }
    }
    const face = this.face()
    if (face === undefined) {
      return { ok: false, error: { code: 'browserPlusTranslate/engine-unavailable', message: 'the translation service is unavailable' } }
    }
    this.running = true
    // Applied count lives outside the try so a cancel settle can report how
    // many segments were already written into the document (plan-009 T50).
    let done = 0
    try {
      if (mode === 'bilingual') await this.channel.insertCss(BROWSER_PLUS_BILINGUAL_CSS)
      await this.channel.runInPage(BROWSER_PLUS_PAGE_SCRIPT)
      for (;;) {
        signal?.throwIfAborted()
        const pageSize = settings.provider === 'dsh-llm' ? LLM_ENGINE_PAGE_SEGMENTS : ENGINE_PAGE_SEGMENTS
        const page = await this.channel.runInPage(`window.__browserPlusTr.extract(${String(pageSize)})`) as {
          nodes: readonly { readonly id: number; readonly text: string }[]
          done: boolean
        }
        if (page.nodes.length > 0) {
          const outcome = await face.translate({
            segments: page.nodes.map(node => node.text),
            target: settings.target,
            ...(settings.source === undefined ? {} : { source: settings.source }),
            provider: settings.provider,
            ...(settings.provider === 'deepl' && settings.deeplKey !== undefined ? { deeplKey: settings.deeplKey } : {}),
            ...(settings.provider === 'dsh-llm' && settings.llmModel !== undefined ? { llmModel: settings.llmModel } : {}),
          }, signal)
          if (!outcome.ok) return { ok: false, error: { code: outcome.error.code, message: outcome.error.message } }
          const entries = page.nodes.map((node, index) => ({ id: node.id, text: outcome.value.translations[index] ?? node.text }))
          await this.channel.runInPage(`window.__browserPlusTr.apply(${JSON.stringify(mode)}, ${JSON.stringify(entries)})`)
          done += page.nodes.length
          callbacks.onProgress?.({ done, total: undefined })
        }
        if (page.done) {
          callbacks.onProgress?.({ done, total: done })
          return { ok: true, segments: done }
        }
      }
    } catch (error) {
      if (signal?.aborted === true) {
        return { ok: false, error: { code: 'gateway/cancelled', message: 'translation cancelled' }, applied: done }
      }
      return { ok: false, error: { code: 'browserPlusTranslate/engine-page', message: error instanceof Error ? error.message : String(error) } }
    } finally {
      this.running = false
    }
  }

  /**
   * Switch the translated document between layout modes with zero translation
   * round trips: the page re-applies its cached translations.
   * @param mode - target layout.
   * @returns how many cached segments were re-applied.
   */
  async migrate(mode: BrowserPlusTranslateMode): Promise<{ migrated: number; mode: string }> {
    if (mode === 'bilingual') await this.channel.insertCss(BROWSER_PLUS_BILINGUAL_CSS)
    return await this.channel.runInPage(`window.__browserPlusTr.migrate(${JSON.stringify(mode)})`) as { migrated: number; mode: string }
  }

  /**
   * Restore every original text in the current document.
   * @returns how many nodes were reverted (0 when nothing was translated).
   */
  async restore(): Promise<{ restored: number }> {
    return await this.channel.runInPage('window.__browserPlusTr.restore()') as { restored: number }
  }
}
