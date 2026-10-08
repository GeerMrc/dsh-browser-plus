// Client apply assembly spec (plan R5): registration faces, bridge detection,
// keepMounted wiring, shared store identity, and the ADR-0007 shortcut fallback.
import { describe, expect, it, vi } from 'vitest'
vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  Button: (props: { children?: unknown }) => props.children,
  Tooltip: (props: { children?: unknown }) => props.children,
  IconChevronLeftOutlineRegular: () => null,
  IconChevronRightOutlineRegular: () => null,
  IconLinkOutlineRegular: () => null,
  IconRefreshOutlineRegular: () => null,
  IconRightUpOutlineRegular: () => null,
  IconGlobeOutlineRegular: () => null,
  GuideArtworkBrowser: () => null,
}))
import { apply, inject } from '../../src/client/index.ts'

interface SeatCall { readonly name: string; readonly options: Record<string, unknown> }

function makeCtx(overrides: { readonly desktopBridge?: object } = {}) {
  const effects: Array<() => void> = []
  const seats: SeatCall[] = []
  const tabRegistrations: Array<Record<string, unknown>> = []
  const localeRegistrations: Array<[string, unknown]> = []
  const lazyInjections: Array<[string[], (scope: unknown) => void]> = []
  const registerShortcut = vi.fn()
  const ctx = {
    effect: vi.fn((fn: () => void) => { effects.push(fn); return () => {} }),
    inject: vi.fn((names: string[], fn: (scope: unknown) => void) => { lazyInjections.push([names, fn]) }),
    locale: {
      bind: vi.fn(() => (key: string) => key),
      register: vi.fn((ns: string, dict: unknown) => { localeRegistrations.push([ns, dict]) }),
    },
    sidebarRightTabs: { register: vi.fn((definition: Record<string, unknown>) => { tabRegistrations.push(definition) }) },
    sidebarRight: { openTabs: { getSnapshot: () => [] }, commandTarget: vi.fn(), openTabFromTarget: vi.fn() },
    slots: { inject: vi.fn(() => () => {} ) },
    shortcuts: { register: registerShortcut },
  }
  return { ctx, effects, seats, tabRegistrations, localeRegistrations, lazyInjections, registerShortcut }
}

describe('apply assembly (apply.client face)', () => {
  it('declares the four service injects', () => {
    expect(inject).toEqual(['slots', 'locale', 'sidebarRight', 'sidebarRightTabs'])
  })

  it('registers the locale dictionary and the browser tab kind', () => {
    const lab = makeCtx()
    apply(lab.ctx as never)
    lab.effects.forEach(run => run())
    expect(lab.localeRegistrations[0][0]).toBe('browserPlus')
    expect(lab.tabRegistrations[0].kind).toBe('browser')
    expect(lab.tabRegistrations[0].multiple).toBe(true)
    // no bridge injected -> keepMounted false (dual-condition detection)
    expect(lab.tabRegistrations[0].keepMounted).toBe(false)
  })

  it('keepMounted becomes true only with a protocol-1 bridge', () => {
    const globalWithBridge = globalThis as typeof globalThis & { dshDesktop?: { protocolVersion: number; browser?: object } }
    const original = globalWithBridge.dshDesktop
    globalWithBridge.dshDesktop = { protocolVersion: 1, browser: { acquire: vi.fn(), release: vi.fn(), onOpenRequested: vi.fn() } }
    try {
      const lab = makeCtx()
      apply(lab.ctx as never)
      lab.effects.forEach(run => run())
      expect(lab.tabRegistrations[0].keepMounted).toBe(true)
    } finally {
      globalWithBridge.dshDesktop = original
    }
  })

  it('shortcut conflict degrades to unregistered without throwing (ADR-0007)', () => {
    const lab = makeCtx()
    lab.registerShortcut.mockImplementation(() => { throw new Error('Conflicting shortcut defaults') })
    apply(lab.ctx as never)
    expect(() => { lab.lazyInjections.forEach(([names, fn]) => { if (names.includes('shortcuts')) fn({ effect: (g: () => void) => g(), shortcuts: { register: lab.registerShortcut } }) }) }).not.toThrow()
    expect(lab.registerShortcut).toHaveBeenCalled()
  })

  it('registers body and title seats through slots.inject', () => {
    const lab = makeCtx()
    apply(lab.ctx as never)
    lab.effects.forEach(run => run())
    const seatNames = lab.ctx.slots.inject.mock.calls.map((call: unknown[]) => call[0] as string)
    expect(seatNames).toContain('sidebar.right.pane.tab')
    expect(seatNames).toContain('sidebar.right.pane.tab.title')
  })
})
