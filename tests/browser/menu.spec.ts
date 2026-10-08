// Context-menu construction face (plan R3): screen-to-client coordinate math
// and the dynamic-label entry builder shared by the toolbar face (T35 extends
// the same seam with two-state translate entries carrying a language param).
import { describe, expect, it } from 'vitest'
import type { MenuItem } from '@deepseek-ai/dsh-client-ui-primitives'
import { buildBrowserPlusMenuEntries, screenToClient, type ScreenOrigin } from '../../src/client/browser/menu.ts'

const t = (key: string, params?: Record<string, string>): string => key + (params === undefined ? '' : JSON.stringify(params))
const items = (entries: ReturnType<typeof buildBrowserPlusMenuEntries>): MenuItem[] =>
  entries.filter((entry): entry is MenuItem => !('type' in entry))

const mac = (): ScreenOrigin => ({ screenX: 1200, screenY: 300, outerWidth: 1024, innerWidth: 1024, outerHeight: 900, innerHeight: 820 })

describe('screenToClient coordinate translation (F6: Electron context-menu screen DIPs)', () => {
  it('subtracts the window screen origin and the title-bar chrome (macOS-like, no side borders)', () => {
    expect(screenToClient({ x: 1420, y: 900 }, mac())).toEqual({ x: 220, y: 520 })
  })

  it('accounts for symmetric side borders (windows-like outer > inner width)', () => {
    const view = { ...mac(), outerWidth: 1040, innerWidth: 1024 }
    expect(screenToClient({ x: 1420, y: 900 }, view)).toEqual({ x: 212, y: 520 })
  })

  it('pure affine subtraction — negative results stay unclamped (the Menu primitive owns viewport clamping)', () => {
    expect(screenToClient({ x: 0, y: 0 }, mac())).toEqual({ x: -1200, y: -380 })
  })

  it('fullscreen (outer === inner) yields the plain screen-origin subtraction', () => {
    const view: ScreenOrigin = { screenX: 0, screenY: 0, outerWidth: 1024, innerWidth: 1024, outerHeight: 820, innerHeight: 820 }
    expect(screenToClient({ x: 100, y: 50 }, view)).toEqual({ x: 100, y: 50 })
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
