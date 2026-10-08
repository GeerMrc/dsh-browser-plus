// Context-menu construction face (plan R3/F7): the webview context-menu
// params already arrive in host-window client coordinates (H1), clamped into
// the visible viewport rect as a containment fallback; plus the dynamic-label
// entry builder shared with T35.
import { describe, expect, it } from 'vitest'
import type { MenuItem } from '@deepseek-ai/dsh-client-ui-primitives'
import { buildBrowserPlusMenuEntries, clampPointIntoRect } from '../../src/client/browser/menu.ts'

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

describe('buildBrowserPlusMenuEntries (T21 dynamic label framework)', () => {
  it('emits the four first-version entries with labels through t', () => {
    const entries = buildBrowserPlusMenuEntries(t, { canGoBack: true, canGoForward: true, hasTarget: true, canOpenExternal: true })
    expect(entries).toEqual([
      { id: 'back', label: 'back', disabled: false },
      { id: 'forward', label: 'forward', disabled: false },
      { id: 'reload', label: 'reload', disabled: false },
      { id: 'openExternal', label: 'external', disabled: false },
    ])
  })

  it('derives disabled from navigation facts (toolbar-parity conditions)', () => {
    const entries = items(buildBrowserPlusMenuEntries(t, { canGoBack: false, canGoForward: false, hasTarget: false, canOpenExternal: false }))
    expect(entries).toHaveLength(4)
    expect(entries.every((entry) => entry.disabled === true)).toBe(true)
  })

  it('unknown address keeps openExternal disabled while a target enables reload', () => {
    const byId = new Map(items(buildBrowserPlusMenuEntries(t, { canGoBack: false, canGoForward: false, hasTarget: true, canOpenExternal: false })).map((entry) => [entry.id, entry]))
    expect(byId.get('reload')?.disabled).toBe(false)
    expect(byId.get('openExternal')?.disabled).toBe(true)
  })

  it('the translate face accepts runtime params (T35 two-state seam)', () => {
    const withParams = (key: string, params?: Record<string, string>): string => `${key}:${params?.language ?? ''}`
    const entries = buildBrowserPlusMenuEntries(withParams, { canGoBack: true, canGoForward: true, hasTarget: true, canOpenExternal: true })
    expect(entries[0]).toMatchObject({ id: 'back', label: 'back:' })
  })
})
