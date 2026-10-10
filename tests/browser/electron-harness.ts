/** Fake-webview harness (official electron-harness.client.ts paradigm): a real
 * presentation is faked at the createElement seam, native methods are object-
 * assigned onto a plain element, and events are dispatched as DOM events. */
import { vi } from 'vitest'
import type { DesktopBrowserBridge, DesktopBrowserLeaseId, DesktopBrowserReservation } from '../../src/types.ts'
import type { WebviewElement } from '../../src/client/electron/presentation.ts'
import { ElectronPlusPresentation } from '../../src/client/electron/presentation.ts'

export interface FakeWebview extends WebviewElement {
  readonly loadURL: ReturnType<typeof vi.fn>
  readonly clearHistory: ReturnType<typeof vi.fn>
  readonly goBack: ReturnType<typeof vi.fn>
  readonly goForward: ReturnType<typeof vi.fn>
  readonly reload: ReturnType<typeof vi.fn>
  readonly executeJavaScript: ReturnType<typeof vi.fn>
  readonly insertCSS: ReturnType<typeof vi.fn>
  setNative(state: { url?: string; title?: string; loading?: boolean; canGoBack?: boolean; canGoForward?: boolean }): void
  emit(name: string, props?: Record<string, unknown>): void
}

export function createFakeWebview(): FakeWebview {
  const native = { url: 'about:blank', title: '', loading: false, canGoBack: false, canGoForward: false, userAgent: 'Mozilla/5.0 dsh-desktop/1.0 Chrome/126.0.0.0 Electron/31.0.0 Safari/537.36' }
  const base = document.createElement('section')
  const webview = base as unknown as FakeWebview
  Object.assign(webview, {
    loadURL: vi.fn(async (url: string) => { native.url = url }),
    getURL: () => native.url,
    getTitle: () => native.title,
    canGoBack: () => native.canGoBack,
    canGoForward: () => native.canGoForward,
    clearHistory: vi.fn(() => { native.canGoBack = false; native.canGoForward = false }),
    goBack: vi.fn(() => { native.canGoBack = false }),
    goForward: vi.fn(() => { native.canGoForward = false }),
    reload: vi.fn(),
    isLoading: () => native.loading,
    // Indirect eval keeps the fake's in-page semantics close to the real tag.
    executeJavaScript: vi.fn(async (code: string) => (0, eval)(code)),
    insertCSS: vi.fn(async (css: string) => {
      const style = document.createElement('style')
      style.textContent = css
      document.head.append(style)
      return 'bp-style'
    }),
    setUserAgent: vi.fn((ua: string) => { native.userAgent = ua }),
    getUserAgent: () => native.userAgent,
    setNative: (state: typeof native) => { Object.assign(native, state) },
    emit: (name: string, props?: Record<string, unknown>) => {
      base.dispatchEvent(Object.assign(new Event(name), props))
    },
  })
  return webview
}

export interface FakeBridge {
  readonly bridge: DesktopBrowserBridge
  readonly acquire: ReturnType<typeof vi.fn>
  readonly release: ReturnType<typeof vi.fn>
  emitOpen(lease: string, url: string): void
}

export function createFakeBridge(): FakeBridge {
  const listeners = new Map<string, Set<(url: string) => void>>()
  const acquire = vi.fn(async (workspace: string): Promise<DesktopBrowserReservation> => ({
    lease: `lease-${workspace}` as unknown as DesktopBrowserLeaseId, partition: `part-${workspace}`,
  }))
  const release = vi.fn(async () => {})
  return {
    bridge: {
      acquire, release,
      onOpenRequested: (lease, listener) => {
        const set = listeners.get(lease) ?? new Set()
        set.add(listener)
        listeners.set(lease, set)
        return () => { set.delete(listener) }
      },
    },
    acquire, release,
    emitOpen: (lease, url) => { for (const fn of listeners.get(lease) ?? []) fn(url) },
  }
}

export function stubPresentation(webview: FakeWebview): ElectronPlusPresentation {
  const presentation = new ElectronPlusPresentation({ mounted: () => {}, unmounted: () => {} })
  return Object.assign(presentation, {
    createElement: vi.fn(() => webview),
    present: vi.fn(),
    clear: vi.fn(),
    show: vi.fn(),
    dispose: vi.fn(),
  }) as unknown as ElectronPlusPresentation
}

export const resolvedWorkspace = (): ((signal: AbortSignal) => Promise<string>) =>
  async () => 'session:test'
