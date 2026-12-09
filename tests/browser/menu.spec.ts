// Context-menu construction face (plan R3/F7): the webview context-menu
// params already arrive in host-window client coordinates (H1), clamped into
// the visible viewport rect as a containment fallback; plus the dynamic-label
// entry builder shared with T35.
import { describe, expect, it } from 'vitest'
import type { MenuItem } from '@deepseek-ai/dsh-client-ui-primitives'
import { browserPlusMetrics } from '../../src/client/view/styles.ts'
import { buildBrowserPlusMenuEntries, clampFlyoutRect, clampFlyoutRectSized, clampPointIntoRect } from '../../src/client/browser/menu.ts'

const t = (key: string, params?: Record<string, string>): string => key + (params === undefined ? '' : JSON.stringify(params))
const items = (entries: ReturnType<typeof buildBrowserPlusMenuEntries>): MenuItem[] =>
  entries.filter((entry): entry is MenuItem => !('type' in entry))

describe('clampPointIntoRect containment fallback (F7)', () => {
  const rect = { left: 100, top: 50, right: 500, bottom: 400 }

  it('leaves an inside point untouched', () => {
    expect(clampPointIntoRect({ x: 200, y: 120 }, rect)).toEqual({ x: 200, y: 120 })
  })

  it('pulls an outside point back inside by the margin on both axes', () => {
    expect(clampPointIntoRect({ x: 5000, y: 5000 }, rect)).toEqual({ x: 492, y: 392 })
    expect(clampPointIntoRect({ x: 0, y: 0 }, rect)).toEqual({ x: 108, y: 58 })
  })

  it('the margin is configurable', () => {
    expect(clampPointIntoRect({ x: 5000, y: 5000 }, rect, 0)).toEqual({ x: 500, y: 400 })
  })
})

describe('clampFlyoutRect edge containment (plan-018 T62)', () => {
  const viewport = { width: 1024, height: 768 }

  it('leaves a mid-screen anchor untouched', () => {
    expect(clampFlyoutRect(200, 100, 3, viewport)).toEqual({ left: 200, top: 100 })
  })

  it('pulls a bottom-right anchor back so the estimated panel fits', () => {
    // panel geometry: 260px wide, rows*34+8 tall (R20: 34 = padding 7×2 + line 20)
    expect(clampFlyoutRect(1000, 740, 10, viewport)).toEqual({ left: 756, top: 412 })
  })

  it('never clamps past the margin when the panel would exceed the viewport', () => {
    expect(clampFlyoutRect(500, 400, 60, { width: 300, height: 300 })).toEqual({ left: 32, top: 8 })
  })
})

describe('clampFlyoutRectSized (measured-placement path, plan-021 T66)', () => {
  it('agrees with the estimate variant at the estimate sizes', () => {
    const viewport = { width: 1024, height: 768 }
    expect(clampFlyoutRectSized(1000, 740, 260, 348, viewport)).toEqual(clampFlyoutRect(1000, 740, 10, viewport))
  })

  it('clamps with the measured width, not the 260 estimate', () => {
    expect(clampFlyoutRectSized(1000, 740, 200, 76, { width: 1024, height: 768 })).toEqual({ left: 816, top: 684 })
  })

  it('R22-4: the estimate derives from the shared metric constants, not local copies', () => {
    // Single source: menu.ts consumes browserPlusMetrics for the panel width,
    // row height, and panel padding — styles.spec pins the same values.
    const viewport = { width: 1024, height: 768 }
    const rows = 4
    expect(clampFlyoutRect(1000, 740, rows, viewport))
      .toEqual(clampFlyoutRectSized(1000, 740, browserPlusMetrics.barDropMaxWidth, rows * browserPlusMetrics.barDropRowHeight + browserPlusMetrics.barDropPanelPad, viewport))
  })
})

describe('buildBrowserPlusMenuEntries (T21 dynamic label framework)', () => {
  it('emits the four first-version entries with labels through t', () => {
    const entries = buildBrowserPlusMenuEntries(t, { canGoBack: true, canGoForward: true, hasTarget: true, canOpenExternal: true })
    expect(entries).toEqual([
      { id: 'bookmarks', label: 'menu.bookmarks', disabled: false },
      { id: 'back', label: 'back', disabled: false },
      { id: 'forward', label: 'forward', disabled: false },
      { id: 'reload', label: 'reload', disabled: false },
      { id: 'openExternal', label: 'external', disabled: false },
      { id: 'newIsolatedTab', label: 'menu.newIsolatedTab', disabled: false },
      { id: 'bookmarkManager', label: 'menu.bookmarkManager', disabled: false },
    ])
  })

  it('derives disabled from navigation facts (toolbar-parity conditions)', () => {
    const entries = items(buildBrowserPlusMenuEntries(t, { canGoBack: false, canGoForward: false, hasTarget: false, canOpenExternal: false }))
    expect(entries).toHaveLength(7)
    // newIsolatedTab + bookmarkManager stay enabled with no target
    expect(entries.filter((entry) => entry.id !== 'newIsolatedTab' && entry.id !== 'bookmarkManager' && entry.id !== 'bookmarks').every((entry) => entry.disabled === true)).toBe(true)
    expect(entries.find((entry) => entry.id === 'bookmarkManager')?.disabled).toBe(false)
  })

  it('unknown address keeps openExternal disabled while a target enables reload', () => {
    const byId = new Map(items(buildBrowserPlusMenuEntries(t, { canGoBack: false, canGoForward: false, hasTarget: true, canOpenExternal: false })).map((entry) => [entry.id, entry]))
    expect(byId.get('reload')?.disabled).toBe(false)
    expect(byId.get('openExternal')?.disabled).toBe(true)
  })

  it('the translate face accepts runtime params (T35 two-state seam)', () => {
    const withParams = (key: string, params?: Record<string, string>): string => `${key}:${params?.language ?? ''}`
    const entries = buildBrowserPlusMenuEntries(withParams, { canGoBack: true, canGoForward: true, hasTarget: true, canOpenExternal: true })
    expect(entries.find(entry => entry.id === 'back')).toMatchObject({ label: 'back:' })
  })
})

describe('buildBrowserPlusMenuEntries translate entries (T35 two-state)', () => {
  const base = { canGoBack: false, canGoForward: false, hasTarget: true, canOpenExternal: true }

  it('without translate state the four entries stay (degraded surfaces)', () => {
    const entries = buildBrowserPlusMenuEntries(t, base)
    expect(entries.map(entry => entry.id)).toEqual(['bookmarks', 'back', 'forward', 'reload', 'openExternal', 'newIsolatedTab', 'bookmarkManager'])
  })

  it('off state emits 翻译为〈目标语言〉 with the target label injected', () => {
    const entries = items(buildBrowserPlusMenuEntries(t, { ...base, translate: { status: 'off', targetLabel: '简体中文' } }))
    expect(entries.map(entry => entry.id)).toEqual(['bookmarks', 'back', 'forward', 'reload', 'translate', 'openExternal', 'newIsolatedTab', 'bookmarkManager'])
    expect(entries[4]).toMatchObject({ id: 'translate', label: 'translate{"language":"简体中文"}', disabled: false })
  })

  it('off without a page target keeps the entry disabled', () => {
    const entries = items(buildBrowserPlusMenuEntries(t, { ...base, hasTarget: false, translate: { status: 'off', targetLabel: '简体中文' } }))
    expect(entries[4]!.disabled).toBe(true)
  })

  it('running state is a disabled translate entry', () => {
    const entries = items(buildBrowserPlusMenuEntries(t, { ...base, translate: { status: 'running', targetLabel: 'en' } }))
    expect(entries[4]).toMatchObject({ id: 'translate', disabled: true })
  })

  it('done state flips to the restore-original entry', () => {
    const entries = items(buildBrowserPlusMenuEntries(t, { ...base, translate: { status: 'done', targetLabel: 'en' } }))
    expect(entries.map(entry => entry.id)).toEqual(['bookmarks', 'back', 'forward', 'reload', 'restoreOriginal', 'openExternal', 'newIsolatedTab', 'bookmarkManager'])
    expect(entries[4]).toMatchObject({ id: 'restoreOriginal', label: 'restoreOriginal', disabled: false })
  })

  it('the translate entry carries the published shortcut keys', () => {
    const entries = items(buildBrowserPlusMenuEntries(t, {
      ...base, translate: { status: 'off', targetLabel: 'en' },
      shortcuts: { back: undefined, forward: undefined, reload: undefined, translate: { keys: ['⌘', '⌥', 'T'] } },
    }))
    expect(entries[4]).toMatchObject({ shortcut: { keys: ['⌘', '⌥', 'T'] } })
  })
})
