// Context-menu construction face (plan R3): guest->host coordinate math and
// the dynamic-label entry builder shared by the toolbar face (T35 extends the
// same seam with two-state translate entries carrying a language param).
import { describe, expect, it } from 'vitest'
import type { MenuItem } from '@deepseek-ai/dsh-client-ui-primitives'
import { buildBrowserPlusMenuEntries, guestToHost } from '../../src/client/browser/menu.ts'

const t = (key: string, params?: Record<string, string>): string => key + (params === undefined ? '' : JSON.stringify(params))
const items = (entries: ReturnType<typeof buildBrowserPlusMenuEntries>): MenuItem[] =>
  entries.filter((entry): entry is MenuItem => !('type' in entry))

describe('guestToHost coordinate translation (T21)', () => {
  it('offsets the guest point by the host element origin', () => {
    expect(guestToHost({ x: 120, y: 80 }, { left: 200, top: 100 })).toEqual({ x: 320, y: 180 })
    expect(guestToHost({ x: 0, y: 0 }, { left: -40, top: 12 })).toEqual({ x: -40, y: 12 })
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
