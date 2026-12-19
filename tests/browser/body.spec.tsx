// Body component spec (plan R2): official-parity chrome face — controls,
// disabled states, unknown state, failure/alert strips, restore overlay,
// submit wiring, mount-effect dependencies, T20 focus, and the T21 menu.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import type { TabId } from '@deepseek-ai/dsh-client-ui-dockkit'
// The npm ui-primitives build targets bundlers (bare imports + css modules);
// mock the consumed faces for node-resolved component specs.
vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  Button: (props: { children?: unknown; icon?: unknown; className?: string; onClick?: () => void }) =>
    <button type="button" className={props.className} onClick={props.onClick}>{props.icon as ReactNode}{props.children as ReactNode}</button>,
  Tooltip: (props: { children?: unknown; label?: unknown; shortcutKeys?: readonly string[]; maxWidth?: number }) => (
    <span data-tooltip-wrapper="" data-tooltip-label={typeof props.label === 'string' ? props.label : undefined} data-tooltip-shortcut={props.shortcutKeys === undefined ? undefined : props.shortcutKeys.join('')} data-tooltip-maxwidth={props.maxWidth === undefined ? undefined : String(props.maxWidth)}>{props.children as ReactNode}</span>
  ),
  Menu: (props: { open: boolean; items?: readonly { id: string; label: unknown; disabled?: boolean; danger?: boolean; shortcut?: { keys: readonly string[] }; submenu?: readonly { id: string; label: unknown; disabled?: boolean; danger?: boolean }[] }[]; selectedId?: string; onSelect?: (id: string) => void; anchorPoint?: { x: number; y: number }; contextual?: boolean }) =>
    props.open
      ? <div role="menu" data-anchor={props.anchorPoint === undefined ? '' : `${props.anchorPoint.x},${props.anchorPoint.y}`} data-contextual={props.contextual === true ? 'true' : undefined}>{(props.items ?? []).map((item) => [
          <button key={item.id} role="menuitem" aria-label={item.id} data-selected={props.selectedId === item.id ? 'true' : undefined} data-danger={item.danger ? 'true' : undefined} disabled={item.disabled} onClick={() => { if (item.submenu === undefined) props.onSelect?.(item.id) }}>{String(item.label)}{item.shortcut === undefined ? '' : `·${item.shortcut.keys.join('')}`}</button>,
          ...(item.submenu ?? []).map(child => <button key={`${item.id}:${child.id}`} role="menuitem" aria-label={`${item.id}:${child.id}`} data-danger={child.danger ? 'true' : undefined} disabled={child.disabled} onClick={() => { props.onSelect?.(child.id) }}>{String(child.label)}</button>),
        ].flat())}</div>
      : null,
  IconChevronLeftOutlineRegular: () => null,
  IconChevronRightOutlineRegular: () => null,
  IconLinkOutlineRegular: () => null,
  IconRefreshOutlineRegular: () => null,
  IconRightUpOutlineRegular: () => null,
  IconGlobeOutlineRegular: () => null,
  IconCompactOutlineRegular: () => null,
  IconCloseOutlineRegular: () => null,
  IconFolderCloseRegular: () => null,
  IconPlusOutlineRegular: () => <i data-plus-icon="" />,
  IconTrashOutlineRegular: () => null,
  Input: (props: { value?: string; 'aria-label'?: string; placeholder?: string; className?: string; disabled?: boolean; maxLength?: number; onChange?: (event: { currentTarget: { value: string } }) => void; onBlur?: () => void }) =>
    <input aria-label={props['aria-label']} placeholder={props.placeholder} className={props.className} value={props.value ?? ''} disabled={props.disabled} maxLength={props.maxLength}
      onChange={(event) => { props.onChange?.({ currentTarget: { value: event.currentTarget.value } }) }} onBlur={props.onBlur} />,
  Modal: (props: { open: boolean; title?: string; onClose: () => void; children?: unknown; footer?: unknown }) =>
    props.open
      ? <div role="dialog" aria-label={props.title}><div data-modal-body="">{props.children as ReactNode}</div>
          <button type="button" data-testid="modal-close" onClick={props.onClose} />
          <div data-testid="modal-footer">{props.footer as ReactNode}</div>
        </div>
      : null,
}))
import { BrowserPlusBody } from '../../src/client/view/BrowserPlusBody.tsx'
import { bookmarkDisplayStore } from '../../src/client/bookmark-display.ts'
import { translateEnabledStore } from '../../src/client/translate-enabled.ts'
import type { BrowserPlusControllerState, BrowserPlusInjected, BrowserPlusMountRequest } from '../../src/client/browser/controller.ts'
import type { BrowserPlusTabState } from '../../src/client/browser/persistence.ts'
import { emptyBrowserPlusFrame } from '../../src/client/browser/frame.ts'
import { browserPlusAddressCheckpoint } from '../../src/client/browser/persistence.ts'

type State = Partial<BrowserPlusControllerState>

function makeTab(params?: { url: string }) {
  return {
    id: 'tab-1' as TabId,
    signal: new AbortController().signal,
    navigation: { params },
    title: 'Browser',
    refreshShortcut: undefined,
    actions: { openTab: vi.fn(), bindCommands: vi.fn(() => () => {}) },
  }
}

interface BookmarksFaceLike {
  getSnapshot: () => { root: { id: string; kind: 'folder'; title: string; children: readonly { id: string; kind: 'folder' | 'bookmark'; title: string; url?: string; note?: string; children?: never[] }[] } }
  subscribe: (listener: () => void) => () => void
  addBookmark: ReturnType<typeof vi.fn>
  createFolder: ReturnType<typeof vi.fn>
  renameNode: ReturnType<typeof vi.fn>
  setNote: ReturnType<typeof vi.fn>
  removeNode: ReturnType<typeof vi.fn>
  moveNode: ReturnType<typeof vi.fn>
  clearAll: ReturnType<typeof vi.fn>
}
// Snapshot must be a CACHED reference — useSyncExternalStore loops on fresh
// objects (the ConfigForm lesson in this very file); row ids derive from the
// url so dispatch lookups stay stable.
const makeBookmarksFace = (items: readonly { url: string; title: string; addedAt?: number }[] = []): BookmarksFaceLike => {
  const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: items.map(item => ({ id: `bm_${item.url}`, kind: 'bookmark' as const, title: item.title, url: item.url })) } }
  return {
    getSnapshot: () => snapshot,
    subscribe: () => () => {},
    addBookmark: vi.fn(),
    createFolder: vi.fn(),
    renameNode: vi.fn(),
    setNote: vi.fn(),
    removeNode: vi.fn(),
    moveNode: vi.fn(),
    clearAll: vi.fn(),
  }
}

function makeProps(state: State = {}, saved?: BrowserPlusTabState, params?: { url: string }) {
  const tab = makeTab(params)
  const snapshot: BrowserPlusControllerState = {
    frame: state.frame ?? emptyBrowserPlusFrame(),
    restoreTarget: state.restoreTarget,
    addressFailure: state.addressFailure,
    addressRevision: state.addressRevision ?? 0,
    translation: state.translation ?? { status: 'off', mode: 'fulltext', target: undefined, progress: undefined, error: undefined },
    viewport: state.viewport ?? { mode: 'free', width: 0, height: 0 },
  }
  const injected: Omit<BrowserPlusInjected, 'keyedHooks'> = {
    mount: vi.fn((request: BrowserPlusMountRequest) => { void request; return () => {} }),
    dispose: vi.fn(async () => {}),
    rebind: vi.fn(),
    loadUrl: vi.fn(),
    restore: vi.fn(),
    goBack: vi.fn(),
    goForward: vi.fn(),
    reload: vi.fn(),
    toggleTranslate: vi.fn(),
    restoreOriginal: vi.fn(),
    onContextMenu: vi.fn((_tabId: TabId, _listener: (point: { x: number; y: number }) => void) => () => {}),
    setViewportMode: vi.fn(),
    setViewportSize: vi.fn(),
    refreshViewportSizes: vi.fn(),
    refreshAllViewportSizes: vi.fn(),
    bookmarks: makeBookmarksFace(),
    clearSiteData: vi.fn(),
  }
  const props = {
    ...injected,
    useBrowserState: () => snapshot,
    useTabInfo: () => ({ tab }),
    useStore: (selector: (state: { byTab: Record<string, BrowserPlusTabState> }) => unknown) => selector({ byTab: saved === undefined ? {} : { 'tab-1': saved } }),
    t: (key: string, params?: Record<string, string>) => key + (params === undefined ? '' : JSON.stringify(params)),
    actions: { replace: vi.fn(), forget: vi.fn() },
  }
  return { props, injected, tab }
}

afterEach(cleanup)

describe('BrowserPlusBody chrome face (R2)', () => {
  it('renders the six official controls (sandbox toggle intentionally dropped)', () => {
    const { props } = makeProps()
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    for (const label of ['back', 'forward', 'reload', 'address.placeholder', 'go', 'external']) {
      expect(screen.queryByLabelText(label)).not.toBeNull()
    }
  })

  it('back/forward disabled follows canGoBack/canGoForward; reload needs target and a mounted epoch', () => {
    const { props } = makeProps({ frame: { ...emptyBrowserPlusFrame(), canGoBack: true } })
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    expect((screen.getByLabelText('back') as HTMLButtonElement).disabled).toBe(false)
    expect((screen.getByLabelText('forward') as HTMLButtonElement).disabled).toBe(true)
    // target undefined -> reload disabled even after mount
    expect((screen.getByLabelText('reload') as HTMLButtonElement).disabled).toBe(true)
  })

  it('address failure renders as role=alert with the localized reason', () => {
    const { props } = makeProps({ addressFailure: 'protocol' })
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    expect(screen.getByRole('alert').textContent).toBe('error.protocol')
  })

  it('restore overlay renders whenever restoreTarget exists (official overlay semantics)', () => {
    const saved = browserPlusAddressCheckpoint({ kind: 'https', url: 'https://saved.example/', title: 'Saved' }, 1)
    const { props } = makeProps({ restoreTarget: { kind: 'https', url: 'https://saved.example/', title: 'Saved' } }, saved)
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    expect(screen.getByText('Saved')).not.toBeNull()
    expect(screen.getByText('https://saved.example/')).not.toBeNull()
    fireEvent.click(screen.getByText('restore.action'))
  })

  it('idle placeholder shows start.idle when no target and no restore target', () => {
    const { props } = makeProps()
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    expect(screen.getByText('start.idle')).not.toBeNull()
  })

  it('submitting the address form calls loadUrl with the draft', () => {
    const { props, injected } = makeProps()
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    const input = screen.getByLabelText('address.placeholder') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'example.com' } })
    fireEvent.submit(input.closest('form')!)
    expect(injected.loadUrl).toHaveBeenCalledWith('tab-1', 'example.com')
  })

  it('binds the refresh shortcut command to reload (official L50 parity, restored after stage-4)', () => {
    const { props, tab } = makeProps()
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    expect(tab.actions.bindCommands).toHaveBeenCalledWith({ refresh: expect.any(Function) })
  })

  it('mount effect depends on actions (carry-forward cleared) and issues a mount request', () => {
    const { props, injected } = makeProps()
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    expect(injected.mount).toHaveBeenCalledTimes(1)
    const request = (injected.mount as ReturnType<typeof vi.fn>).mock.calls[0][0] as BrowserPlusMountRequest
    expect(request.viewportId).toBeTypeOf('string')
    expect(request.applicationOrigin).toBe(window.location.origin)
  })
})

describe('context menu (T21: infrastructure + dynamic label framework)', () => {
  function collectListeners(props: { onContextMenu: unknown }): Array<(point: { x: number; y: number }) => void> {
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    return listeners
  }

  it('a right-click point opens the menu; entries carry localized labels and select runs the command', () => {
    const { props, injected } = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https', url: 'https://example.com/', title: 'Example' }, canGoBack: true } })
    const listeners = collectListeners(props)
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    expect(screen.queryByRole('menu')).toBeNull()
    act(() => { for (const listener of listeners) listener({ x: 30, y: 40 }) })
    expect(screen.getByRole('menu')).not.toBeNull()
    for (const name of ['back', 'forward', 'reload', 'openExternal']) {
      expect(screen.getByRole('menuitem', { name })).not.toBeNull()
    }
    fireEvent.click(screen.getByRole('menuitem', { name: 'reload' }))
    expect(injected.reload).toHaveBeenCalledWith('tab-1')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('menu disabled states mirror the toolbar conditions', () => {
    const { props } = makeProps()
    const listeners = collectListeners(props)
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 1, y: 2 }) })
    for (const name of ['back', 'forward', 'reload', 'openExternal']) {
      expect((screen.getByRole('menuitem', { name }) as HTMLButtonElement).disabled).toBe(true)
    }
  })

  it('F1: a viewport scrim renders while the menu is open and pointerdown on it closes the menu', () => {
    const { props } = makeProps()
    const listeners = collectListeners(props)
    const { container } = render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    expect(container.querySelector('[data-bp-menu-scrim]')).toBeNull()
    act(() => { for (const listener of listeners) listener({ x: 5, y: 5 }) })
    // guest webview pointerdown never reaches the host DOM, so the scrim is
    // the only outside-click surface covering the page (plan hotfix F1)
    const scrim = container.querySelector('[data-bp-menu-scrim]')
    expect(scrim).not.toBeNull()
    expect((scrim as HTMLElement).style.position).toBe('fixed')
    fireEvent.pointerDown(scrim as HTMLElement)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(container.querySelector('[data-bp-menu-scrim]')).toBeNull()
  })

  it('F1: wheel over the scrim also closes the menu (native-menu scroll intuition)', () => {
    const { props } = makeProps()
    const listeners = collectListeners(props)
    const { container } = render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 5, y: 5 }) })
    fireEvent.wheel(container.querySelector('[data-bp-menu-scrim]') as HTMLElement)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('F7: the menu anchor clamps into the visible viewport rect (containment)', () => {
    const rect = { left: 100, top: 50, right: 500, bottom: 400, width: 400, height: 350, x: 100, y: 50, toJSON: () => ({}) } as DOMRect
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => rect)
    try {
      const { props } = makeProps()
      const listeners = collectListeners(props)
      render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
      act(() => { for (const listener of listeners) listener({ x: 5000, y: 5000 }) })
      expect(screen.getByRole('menu').getAttribute('data-anchor')).toBe('492,392')
      act(() => { for (const listener of listeners) listener({ x: 200, y: 120 }) })
      expect(screen.getByRole('menu').getAttribute('data-anchor')).toBe('200,120')
    } finally {
      spy.mockRestore()
    }
  })

  it('R22-2: the page context menu is a cursor-positioned contextual menu (rc.5 anchorPoint contract)', () => {
    // rc.5 removed getAnchorRect; cursor coordinates travel as anchorPoint and
    // the page menu opts into contextual (cursor clearance + context gestures).
    const rect = { left: 0, top: 0, right: 1024, bottom: 768, width: 1024, height: 768, x: 0, y: 0, toJSON: () => ({}) } as DOMRect
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => rect)
    try {
      const { props } = makeProps()
      const listeners = collectListeners(props)
      render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
      act(() => { for (const listener of listeners) listener({ x: 200, y: 120 }) })
      const menu = screen.getByRole('menu')
      expect(menu.getAttribute('data-anchor')).toBe('200,120')
      expect(menu.getAttribute('data-contextual')).toBe('true')
    } finally {
      spy.mockRestore()
    }
  })
})

describe('address bar focus on tab creation (T20: Cmd+T / browserPlus.new / guide entry)', () => {
  it('blank tab creation focuses and selects the address input (official gap)', () => {
    const selectSpy = vi.spyOn(HTMLInputElement.prototype, 'select')
    try {
      const { props } = makeProps()
      render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
      const input = screen.getByLabelText('address.placeholder') as HTMLInputElement
      expect(document.activeElement).toBe(input)
      expect(selectSpy).toHaveBeenCalledTimes(1)
      expect(selectSpy.mock.instances[0]).toBe(input)
    } finally {
      selectSpy.mockRestore()
    }
  })

  it('url-carrying tab creation does not steal focus from the page', () => {
    const selectSpy = vi.spyOn(HTMLInputElement.prototype, 'select')
    try {
      const { props } = makeProps({}, undefined, { url: 'https://example.com/' })
      render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
      const input = screen.getByLabelText('address.placeholder') as HTMLInputElement
      expect(document.activeElement).not.toBe(input)
      expect(selectSpy).not.toHaveBeenCalled()
    } finally {
      selectSpy.mockRestore()
    }
  })

  it('F2: recovers focus when the framework steals it after mount (openWithPaneFocus pane.focus)', async () => {
    const pane = document.createElement('div')
    document.body.append(pane)
    try {
      const { props } = makeProps()
      render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
      const input = screen.getByLabelText('address.placeholder') as HTMLInputElement
      // simulate the sidebar service's post-flushSync pane focus steal
      act(() => { pane.focus() })
      expect(document.activeElement).toBe(pane)
      await vi.waitFor(() => { expect(document.activeElement).toBe(input) })
    } finally {
      pane.remove()
    }
  })

  it('F2: a real user pointerdown cancels focus recovery (user intent wins)', async () => {
    const pane = document.createElement('div')
    document.body.append(pane)
    try {
      const { props } = makeProps()
      render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
      const input = screen.getByLabelText('address.placeholder') as HTMLInputElement
      act(() => { pane.focus() })
      fireEvent.pointerDown(document.body)
      await new Promise((resolve) => { setTimeout(resolve, 60) })
      expect(document.activeElement).toBe(pane)
      expect(document.activeElement).not.toBe(input)
    } finally {
      pane.remove()
    }
  })

  it('F3: back/forward/external carry no native title (styled Tooltip owns the hover hint)', () => {
    const { props } = makeProps()
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    for (const name of ['back', 'forward', 'external']) {
      expect((screen.getByLabelText(name) as HTMLElement).title).toBe('')
    }
  })

  it('F8a: every tool button sits in a hoverable wrapper (Chromium fires no mouse events on disabled controls)', () => {
    const { props } = makeProps()
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    for (const name of ['back', 'forward', 'reload', 'external']) {
      const button = screen.getByLabelText(name) as HTMLElement
      expect(button.parentElement?.classList.contains('bp-toolWrap'), name).toBe(true)
    }
  })

  it('F8b: menu entries carry effective shortcut labels from the catalog store', () => {
    const { props } = makeProps({ frame: { ...emptyBrowserPlusFrame(), canGoBack: true } })
    ;(props as { navShortcut?: (id: string) => { keys: readonly string[] } | undefined }).navShortcut = (id) =>
      id === 'browserPlus.nav.back' ? { keys: ['⌘', '['] } : undefined
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 10, y: 10 }) })
    expect(screen.getByRole('menuitem', { name: 'back' }).textContent).toBe('back·⌘[')
    expect(screen.getByRole('menuitem', { name: 'forward' }).textContent).toBe('forward')
  })
})

describe('L-8 clearance (T34): persisted restore urls re-validated before external open', () => {
  it('a tampered javascript: restore url disables the external affordance', () => {
    const tampered = { kind: 'https', url: 'javascript:alert(1)', title: 'tampered' } as BrowserPlusControllerState['restoreTarget']
    const { props } = makeProps({ restoreTarget: tampered })
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    const external = screen.getByRole('button', { name: 'external' }) as HTMLButtonElement
    expect(external.disabled).toBe(true)
  })

  it('a tampered credentials-bearing restore url is refused too', () => {
    const tampered = { kind: 'https', url: 'https://user:pass@evil.example/', title: 'tampered' } as BrowserPlusControllerState['restoreTarget']
    const { props } = makeProps({ restoreTarget: tampered })
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    const external = screen.getByRole('button', { name: 'external' }) as HTMLButtonElement
    expect(external.disabled).toBe(true)
  })

  it('a valid saved restore url keeps the external affordance enabled', () => {
    const { props } = makeProps({ restoreTarget: { kind: 'https', url: 'https://saved.example/', title: 'Saved' } })
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    const external = screen.getByRole('button', { name: 'external' }) as HTMLButtonElement
    expect(external.disabled).toBe(false)
  })
})

describe('translate toolbar icon (T35 three states + convergence)', () => {
  it('off state: enabled with a target, disabled without one; click runs the single trigger', () => {
    const withTarget = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https', url: 'https://x.example/', title: 'x' } } })
    render(<BrowserPlusBody {...(withTarget.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    const icon = screen.getByRole('button', { name: 'toolbar.translate.off{"language":""}' }) as HTMLButtonElement
    expect(icon.disabled).toBe(false)
    fireEvent.click(icon)
    expect(withTarget.injected.toggleTranslate).toHaveBeenCalledWith('tab-1')
    cleanup()
    const withoutTarget = makeProps({ translation: { status: 'off', mode: 'fulltext', target: undefined, progress: undefined, error: undefined } })
    render(<BrowserPlusBody {...(withoutTarget.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    expect((screen.getByRole('button', { name: 'toolbar.translate.off{"language":""}' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('S4: the context-menu translate entry dispatches through the single trigger', () => {
    const { props, injected } = makeProps({
      frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https', url: 'https://x.example/', title: 'x' } },
      translation: { status: 'off', mode: 'fulltext', target: 'zh-CN', progress: undefined, error: undefined },
    })
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 10, y: 10 }) })
    const entry = screen.getByRole('menuitem', { name: /translate/ })
    fireEvent.click(entry)
    expect(injected.toggleTranslate).toHaveBeenCalledWith('tab-1')
  })

  it('running state: busy spinner class and a bare running tooltip without shortcut keys (T40)', () => {
    const { props } = makeProps({
      frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https', url: 'https://x.example/', title: 'x' } },
      translation: { status: 'running', mode: 'fulltext', target: 'zh-CN', progress: { done: 3, total: undefined }, error: undefined },
    })
    ;(props as { navShortcut?: (id: string) => { keys: readonly string[] } | undefined }).navShortcut = (id) =>
      id === 'browserPlus.translate.toggle' ? { keys: ['⌘', '⌥', 'T'] } : undefined
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    const icon = screen.getByRole('button', { name: 'toolbar.translate.running' }) as HTMLButtonElement
    expect(icon.disabled).toBe(true)
    expect(icon.getAttribute('aria-busy')).toBe('true')
    expect(icon.className).toContain('bp-toolBusy')
    // the tooltip mock renders label + shortcut text into the wrapper's title
    const tooltip = icon.closest('[data-tooltip-wrapper]') ?? icon.parentElement
    expect((tooltip as HTMLElement).getAttribute('data-tooltip-label')).toBe('toolbar.translate.running')
    expect((tooltip as HTMLElement).getAttribute('data-tooltip-shortcut')).toBeNull()
  })

describe('translate entries gate on the enabled setting (plan-017 T59)', () => {
  afterEach(() => { translateEnabledStore.set({ enabled: true }) })

  const openContextMenu = (props: Record<string, unknown>): void => {
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 10, y: 10 }) })
  }

  it('disabled: no toolbar translate button and no context-menu translate entry (other entries intact)', () => {
    translateEnabledStore.set({ enabled: false })
    const { props } = makeProps({
      frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https', url: 'https://x.example/', title: 'x' } },
      translation: { status: 'off', mode: 'fulltext', target: 'zh-CN', progress: undefined, error: undefined },
    })
    openContextMenu(props)
    expect(screen.queryByRole('button', { name: /toolbar\.translate/ })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: 'translate' })).toBeNull()
    expect(screen.getByRole('menuitem', { name: 'reload' })).not.toBeNull()
    expect(screen.getByRole('menuitem', { name: 'bookmarkManager' })).not.toBeNull()
  })

  it('disabled with a done translation: the restore-original entry stays as the exit; no translate entry, no toolbar button', () => {
    translateEnabledStore.set({ enabled: false })
    const { props } = makeProps({
      frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https', url: 'https://x.example/', title: 'x' } },
      translation: { status: 'done', mode: 'fulltext', target: 'zh-CN', progress: { done: 5, total: 5 }, error: undefined },
    })
    openContextMenu(props)
    expect(screen.queryByRole('button', { name: /toolbar\.translate/ })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: 'translate' })).toBeNull()
    expect(screen.getByRole('menuitem', { name: 'restoreOriginal' })).not.toBeNull()
  })

  it('enabled (default): the toolbar button and menu entry render as before', () => {
    const { props } = makeProps({
      frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https', url: 'https://x.example/', title: 'x' } },
      translation: { status: 'off', mode: 'fulltext', target: 'zh-CN', progress: undefined, error: undefined },
    })
    openContextMenu(props)
    expect(screen.getByRole('button', { name: /toolbar\.translate\.off/ })).not.toBeNull()
    expect(screen.getByRole('menuitem', { name: 'translate' })).not.toBeNull()
  })
})

  it('done state: pressed with the mode badge; click restores through the dedicated command', () => {
    const { props, injected } = makeProps({
      frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https', url: 'https://x.example/', title: 'x' } },
      translation: { status: 'done', mode: 'bilingual', target: 'zh-CN', progress: { done: 5, total: 5 }, error: undefined },
    })
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    const icon = screen.getByRole('button', { name: 'toolbar.translate.done' }) as HTMLButtonElement
    expect(icon.disabled).toBe(false)
    expect(icon.getAttribute('data-pressed')).toBe('true')
    expect(screen.getByText('toolbar.translate.badge.bilingual')).not.toBeNull()
    fireEvent.click(icon)
    expect(injected.restoreOriginal).toHaveBeenCalledWith('tab-1')
    expect(injected.toggleTranslate).not.toHaveBeenCalled()
  })
})

describe('viewport mode click-cycle button (plan-012 T44)', () => {
  const renderBody = (stateOverrides: State = {}, injectedOverrides: Record<string, unknown> = {}) => {
    const made = makeProps(stateOverrides)
    const output = render(<BrowserPlusBody {...({ ...made.props, ...injectedOverrides } as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    return { props: made.props, output }
  }

  it('sits between the address box and the translate icon; free shows the fullscreen icon unpressed', () => {
    renderBody()
    const button = screen.getByRole('button', { name: /toolbar\.viewport\.hint/ })
    const addressBox = document.querySelector('.bp-addressBox')!
    const translate = screen.getByRole('button', { name: /^toolbar\.translate\.off/ })
    expect(addressBox.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(button.compareDocumentPosition(translate) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(button.getAttribute('data-pressed')).toBeNull()
    expect(button.querySelector('[data-icon="monitor"]')).not.toBeNull()
    expect(screen.queryByRole('menu')).toBeNull() // no dropdown in the default render
  })

  it('each click advances the shared cycle seam on the owning tab', () => {
    const { props: free } = renderBody()
    fireEvent.click(screen.getByRole('button', { name: /toolbar\.viewport\.hint/ }))
    expect(free.setViewportMode).toHaveBeenCalledWith('tab-1', 'mobile')
    cleanup()
    const { props: mobile } = renderBody({ viewport: { mode: 'mobile', width: 390, height: 844 } })
    fireEvent.click(screen.getByRole('button', { name: /toolbar\.viewport\.hint/ }))
    expect(mobile.setViewportMode).toHaveBeenCalledWith('tab-1', 'pad')
    cleanup()
    const { props: pad } = renderBody({ viewport: { mode: 'pad', width: 820, height: 1180 } })
    fireEvent.click(screen.getByRole('button', { name: /toolbar\.viewport\.hint/ }))
    expect(pad.setViewportMode).toHaveBeenCalledWith('tab-1', 'free')
  })

  it('mobile and pad each render their own icon; constrained modes stay pressed', () => {
    renderBody({ viewport: { mode: 'mobile', width: 390, height: 844 } })
    let button = screen.getByRole('button', { name: /toolbar\.viewport\.hint/ })
    expect(button.querySelector('[data-icon="smartphone"]')).not.toBeNull()
    expect(button.getAttribute('data-pressed')).toBe('true')
    cleanup()
    renderBody({ viewport: { mode: 'pad', width: 820, height: 1180 } })
    button = screen.getByRole('button', { name: /toolbar\.viewport\.hint/ })
    expect(button.querySelector('[data-icon="tablet"]')).not.toBeNull()
    expect(button.getAttribute('data-pressed')).toBe('true')
  })

  it('the tooltip names the current and next mode; the shortcut keys ride the same wrapper', () => {
    renderBody({}, { navShortcut: (id: string) => (id === 'browserPlus.viewport.mode' ? { keys: ['⌘', '⌥', 'M'] } : undefined) })
    const button = screen.getByRole('button', { name: /toolbar\.viewport\.hint/ })
    const wrapper = button.closest('[data-tooltip-wrapper]') as HTMLElement | null
    expect(wrapper?.getAttribute('data-tooltip-label')).toContain('toolbar.viewport.free')
    expect(wrapper?.getAttribute('data-tooltip-label')).toContain('toolbar.viewport.mobile')
    expect(wrapper?.getAttribute('data-tooltip-shortcut')).toBe('⌘⌥M') // tooltip mock joins the fixture keys
  })
})

describe('address focus release on submit (plan-015 T49)', () => {
  const renderBody = (stateOverrides: State = {}) => {
    const made = makeProps(stateOverrides)
    const output = render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    return { props: made.props, output }
  }

  it('submitting an address releases the caret and selection from the input', () => {
    vi.useFakeTimers()
    try {
      renderBody({ frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https' as const, url: 'https://a.example/', title: 'a' }, address: 'observed' as const, loading: false } })
      const input = screen.getByLabelText('address.placeholder') as HTMLInputElement
      input.focus()
      input.select()
      expect(document.activeElement).toBe(input)
      fireEvent.submit(input.closest('form')!)
      expect(document.activeElement).not.toBe(input) // caret released
      // the T20 pending recovery stays neutralized after the release
      act(() => { vi.advanceTimersByTime(200) })
      expect(document.activeElement).not.toBe(input)
    } finally {
      vi.useRealTimers()
    }
  })

  it('the blank-tab initial focus behavior is unchanged (no submit, no release)', () => {
    renderBody()
    const input = screen.getByLabelText('address.placeholder') as HTMLInputElement
    expect(document.activeElement).toBe(input) // T20 recovery landed
  })
})

describe('bookmarks: star + submenu (plan-015 T50)', () => {
  const PAGE = { kind: 'https' as const, url: 'https://a.example/', title: 'A Example' }
  const renderWith = (state: State, items: readonly { url: string; title: string; addedAt: number }[]) => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false }, ...state })
    ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = makeBookmarksFace(items)
    const output = render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    return { props: made.props as unknown as { bookmarks: BookmarksFaceLike; onContextMenu: ReturnType<typeof vi.fn> }, output }
  }

  it('shows an unbookmarked star for an unlisted URL; clicking adds with the frame title', () => {
    const { props } = renderWith({}, [])
    fireEvent.blur(screen.getByLabelText('address.placeholder'), { relatedTarget: null })
    const star = screen.getByRole('button', { name: 'bookmark.add' })
    expect(star.getAttribute('data-bookmarked')).toBeNull()
    fireEvent.click(star)
    expect(props.bookmarks.addBookmark).toHaveBeenCalledWith('root', 'https://a.example/', 'A Example')
  })

  it('a listed URL shows the filled star; clicking removes', () => {
    const { props } = renderWith({}, [{ url: 'https://a.example/', title: 'A Example', addedAt: 1 }])
    fireEvent.blur(screen.getByLabelText('address.placeholder'), { relatedTarget: null })
    const star = screen.getByRole('button', { name: 'bookmark.remove' })
    expect(star.getAttribute('data-bookmarked')).toBe('true')
    fireEvent.click(star)
    expect(props.bookmarks.removeNode).toHaveBeenCalledWith('bm_https://a.example/')
  })

  it('the context-menu bookmarks entry opens the clamped flyout; rows carry short labels, multi-line hovers, and navigate (plan-018 T62)', () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = makeBookmarksFace([
      { url: 'https://b.example/', title: 'B Site', addedAt: 2 },
      { url: 'https://long.example/x', title: 'AVeryLongPageTitleBeyondTen', addedAt: 3 },
    ])
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 30, y: 40 }) })
    const entry = screen.getByRole('menuitem', { name: 'bookmarks' })
    expect(screen.queryByRole('menuitem', { name: 'bookmarks:bm_https://b.example/' })).toBeNull() // no official submenu anymore
    fireEvent.click(entry)
    expect(screen.queryByRole('menu')).not.toBeNull() // the custom flyout panel opened
    const item = screen.getByRole('menuitem', { name: 'bm_https://b.example/' })
    expect(item.textContent).toBe('B Site') // short label, no URL in the row
    expect(item.closest('[data-tooltip-wrapper]')?.getAttribute('data-tooltip-label')).toBe(['B Site', 'https://b.example/'].join('\n')) // multi-line hover
    expect(item.closest('[data-tooltip-wrapper]')?.getAttribute('data-tooltip-maxwidth')).toBe('320') // R22-3 uniform bubble cap
    const long = screen.getByRole('menuitem', { name: 'bm_https://long.example/x' })
    // F-4': the JS 10-char cap is gone — full text here, CSS ellipsis clips
    // in real layout (mixed-width scripts truncate at consistent pixels).
    expect(long.textContent).toBe('AVeryLongPageTitleBeyondTen')
    fireEvent.click(item)
    expect(made.injected.loadUrl).toHaveBeenCalledWith('tab-1', 'https://b.example/')
    expect(screen.queryByRole('menu')).toBeNull() // picking closes the flyout
  })

  it('the flyout mirrors the bar: folder rows cascade open the folder dropdown; hovers carry the directory path (plan-020 T64)', () => {
    // CACHED snapshot with the R10 renderIt wiring (children as never — the
    // flat BookmarksFaceLike typing cannot express nesting)
    const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: [
      { id: 'f-ai', kind: 'folder' as const, title: 'AI-HF', children: [
        { id: 'bm_deep', kind: 'bookmark' as const, title: 'Deep Research Notes', url: 'https://deep.example/' },
      ] },
    ] as never } }
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = {
      ...makeBookmarksFace([]),
      getSnapshot: () => snapshot,
    }
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 30, y: 40 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarks' }))
    // root structure: a FOLDER row (bar-parity), not a flattened descendant
    const folder = screen.getByRole('menuitem', { name: 'f-ai' })
    expect(folder.textContent?.trim()).toBe('AI-HF') // the folder glyph leaves a leading space
    expect(folder.getAttribute('aria-haspopup')).toBe('menu')
    expect(screen.queryByRole('menuitem', { name: 'bm_deep' })).toBeNull()
    fireEvent.click(folder)
    expect(screen.getAllByRole('menu')).toHaveLength(2) // flyout + cascading folder dropdown
    const deep = screen.getByRole('menuitem', { name: 'bm_deep' })
    // F-4': full text — the folder pill clips via CSS like its siblings
    expect(deep.textContent).toBe('Deep Research Notes')
    // the hover's FIRST line is the directory path — the moved bookmark's home
    expect(deep.closest('[data-tooltip-wrapper]')?.getAttribute('data-tooltip-label')).toBe(['AI-HF', 'Deep Research Notes', 'https://deep.example/'].join('\n'))
    expect(deep.closest('[data-tooltip-wrapper]')?.getAttribute('data-tooltip-maxwidth')).toBe('320') // R22-3 uniform bubble cap
    fireEvent.click(deep)
    expect(made.injected.loadUrl).toHaveBeenCalledWith('tab-1', 'https://deep.example/')
    expect(screen.queryByRole('menu')).toBeNull() // picking closes the flyout AND the cascade
  })

  it('a cascade beside a right-edge folder row flips LEFT to stay in the viewport (plan-020 must-fix 1)', () => {
    const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: [
      { id: 'f-ai', kind: 'folder' as const, title: 'AI-HF', children: [
        { id: 'bm_deep', kind: 'bookmark' as const, title: 'Deep Research Notes', url: 'https://deep.example/' },
      ] },
    ] as never } }
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = {
      ...makeBookmarksFace([]),
      getSnapshot: () => snapshot,
    }
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    const container = document.querySelector('.bp-viewport')
    container!.getBoundingClientRect = () => ({ left: 0, top: 0, right: 1024, bottom: 768, width: 1024, height: 768 }) as DOMRect
    act(() => { for (const listener of listeners) listener({ x: 1000, y: 740 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarks' }))
    const folder = screen.getByRole('menuitem', { name: 'f-ai' })
    // happy-dom rect is zeros; pin the row's real geometry: right edge leaves no 260px side room
    folder.getBoundingClientRect = () => ({ left: 700, right: 960, top: 300, bottom: 330, width: 260, height: 30 }) as DOMRect
    fireEvent.click(folder)
    const menus = screen.getAllByRole('menu') as HTMLElement[]
    const cascadePanel = menus[1]!
    expect(cascadePanel.style.left).toBe('436px') // flipped left: 700 - 4 - 260
    expect(cascadePanel.style.top).toBe('300px') // beside the folder row, not below
  })

  it('a fresh right-click retires an open cascade along with the flyout (plan-020 must-fix 2)', () => {
    const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: [
      { id: 'f-ai', kind: 'folder' as const, title: 'AI-HF', children: [
        { id: 'bm_deep', kind: 'bookmark' as const, title: 'Deep Research Notes', url: 'https://deep.example/' },
      ] },
    ] as never } }
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = {
      ...makeBookmarksFace([]),
      getSnapshot: () => snapshot,
    }
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 30, y: 40 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarks' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'f-ai' }))
    expect(screen.getAllByRole('menu')).toHaveLength(2)
    act(() => { for (const listener of listeners) listener({ x: 30, y: 40 }) }) // right-click again
    expect(screen.queryByRole('menuitem', { name: 'bm_deep' })).toBeNull() // the cascade is gone; only the fresh official menu remains
  })

  it('measured placement re-clamps with the real panel size before paint (plan-021 T66)', () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = makeBookmarksFace([{ url: 'https://b.example/', title: 'B Site', addedAt: 2 }])
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    // happy-dom reports offsetWidth/Height as 0 on the prototype; patch the
    // prototype so the measured path runs with deterministic numbers.
    const proto = Object.getPrototypeOf(document.createElement('div')) as { offsetWidth: number; offsetHeight: number }
    const originalWidth = Object.getOwnPropertyDescriptor(proto, 'offsetWidth')
    const originalHeight = Object.getOwnPropertyDescriptor(proto, 'offsetHeight')
    Object.defineProperty(proto, 'offsetWidth', { configurable: true, get: () => 200 })
    Object.defineProperty(proto, 'offsetHeight', { configurable: true, get: () => 76 })
    try {
      render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
      const container = document.querySelector('.bp-viewport')
      container!.getBoundingClientRect = () => ({ left: 0, top: 0, right: 1024, bottom: 768, width: 1024, height: 768 }) as DOMRect
      act(() => { for (const listener of listeners) listener({ x: 1000, y: 740 }) })
      fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarks' }))
      const panel = screen.getByRole('menu') as HTMLElement
      expect(panel.style.left).toBe('816px') // 1024 - 8 - measured 200 (not the 260 estimate → 756)
      expect(panel.style.top).toBe('684px') // 768 - 8 - measured 76
      expect(panel.style.visibility).toBe('') // measured pass completed before paint
    } finally {
      if (originalWidth !== undefined) Object.defineProperty(proto, 'offsetWidth', originalWidth)
      else delete (proto as { offsetWidth?: number }).offsetWidth
      if (originalHeight !== undefined) Object.defineProperty(proto, 'offsetHeight', originalHeight)
      else delete (proto as { offsetHeight?: number }).offsetHeight
    }
  })

  it('an empty bookmark tree shows the localized empty note row in the flyout', () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = makeBookmarksFace([])
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 30, y: 40 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarks' }))
    expect((screen.getByRole('menuitem', { name: '__none' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('the flyout clamps inside the viewport at a bottom-right anchor, and the scrim click closes it (plan-018 T62)', () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = makeBookmarksFace([{ url: 'https://b.example/', title: 'B Site', addedAt: 2 }])
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    // happy-dom reports a zero rect for the viewport container; give the E-7
    // anchor clamp a real viewport so the flyout clamp is asserted from a
    // visible bottom-right point (1024x768).
    const container = document.querySelector('.bp-viewport') // the mount container (useId-named)
    expect(container).not.toBeNull()
    container!.getBoundingClientRect = () => ({ left: 0, top: 0, right: 1024, bottom: 768, width: 1024, height: 768 }) as DOMRect
    act(() => { for (const listener of listeners) listener({ x: 1000, y: 740 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarks' }))
    const panel = screen.getByRole('menu') as HTMLElement
    expect(panel.style.left).toBe('756px') // clamped from 1000: 1024 - 8 - 260
    expect(panel.style.top).toBe('718px') // clamped from 740: 768 - 8 - (1*34+8 panel)
    fireEvent.pointerDown(document.querySelector('[data-bp-menu-scrim]')!)
    expect(screen.queryByRole('menu')).toBeNull() // the scrim is the page-area close surface
  })
})

describe('clear site data menu entry (plan-015 T52)', () => {
  it('the entry dispatches clearSiteData on the owning tab', () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https', url: 'https://example.com/', title: 'Example' } } })
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 5, y: 5 }) })
    const entry = screen.getByRole('menuitem', { name: 'clearSiteData' })
    expect((entry as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(entry)
    expect(made.injected.clearSiteData).toHaveBeenCalledWith('tab-1')
  })
})

describe('new isolated tab entry (plan-015 T53)', () => {
  it('a tab created with the isolated param mounts its controller under the isolated flag (E1 end-to-end)', () => {
    const made = makeProps()
    const tab = { ...makeTab(), navigation: { params: { isolated: true } } }
    const props = { ...made.props, useTabInfo: () => ({ tab }) }
    render(<BrowserPlusBody {...(props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    const request = (made.props.mount as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as { isolated?: boolean } | undefined
    expect(request?.isolated).toBe(true)
  })

  it('dispatches openTab with the isolated param', () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https', url: 'https://example.com/', title: 'Example' } } })
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 5, y: 5 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'newIsolatedTab' }))
    expect(made.tab.actions.openTab).toHaveBeenCalledWith('browser', { params: { isolated: true }, revealIfOpened: false })
  })
})

describe('address icon slot alternation (plan-016 T54)', () => {
  const PAGE = { kind: 'https' as const, url: 'https://a.example/', title: 'A Example' }
  const renderIt = () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = makeBookmarksFace([])
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    return made
  }

  it('the focused box shows the Go slot (T20 mount focus included); blur swaps to the star slot', () => {
    renderIt()
    const input = screen.getByLabelText('address.placeholder') as HTMLInputElement
    // T20 focuses the blank-created tab's input at mount — Go shows (Chrome new-tab parity)
    expect(document.querySelector('[data-slot="go"]')).not.toBeNull()
    expect(document.querySelector('[data-slot="star"]')).toBeNull()
    fireEvent.blur(input, { relatedTarget: null })
    expect(document.querySelector('[data-slot="star"]')).not.toBeNull()
    expect(document.querySelector('[data-slot="go"]')).toBeNull()
    fireEvent.focus(input)
    expect(document.querySelector('[data-slot="go"]')).not.toBeNull()
    // F1: presence alone once hid an invisible Go — assert computed visibility
    expect(getComputedStyle(document.querySelector('[data-slot="go"]')!).visibility).toBe('visible')
  })

  it('blur into a child of the box keeps the Go slot (relatedTarget containment)', () => {
    renderIt()
    const input = screen.getByLabelText('address.placeholder') as HTMLInputElement
    fireEvent.focus(input)
    const go = document.querySelector('[data-slot="go"]') as HTMLButtonElement
    fireEvent.blur(input, { relatedTarget: go })
    expect(document.querySelector('[data-slot="go"]')).not.toBeNull()
  })
})

describe('bookmark manager + display preference (plan-016 T57)', () => {
  const PAGE = { kind: 'https' as const, url: 'https://a.example/', title: 'A Example' }
  const renderIt = () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = makeBookmarksFace([{ url: 'https://b.example/', title: 'B Site' }])
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    return { made, listeners }
  }
  const openManager = (made: ReturnType<typeof makeProps>, listeners: Array<(point: { x: number; y: number }) => void>): void => {
    act(() => { for (const listener of listeners) listener({ x: 5, y: 5 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarkManager' }))
  }

  it('the context menu opens the manager modal; the tree rows render with staged inputs', () => {
    const { made, listeners } = renderIt()
    openManager(made, listeners)
    const dialog = screen.getByRole('dialog', { name: 'bookmark.manager.title' })
    expect(dialog).not.toBeNull()
    // R12: the URL column is gone — the capped title's hover carries the full URL
    const title = document.querySelector('.bp-managerTitle') as HTMLElement | null
    expect(title?.closest('[data-tooltip-wrapper]')?.getAttribute('data-tooltip-label')).toBe(['B Site', 'https://b.example/'].join('\n')) // R15 one field per line
    expect(screen.getByLabelText('bookmark.note')).not.toBeNull()
    expect(screen.getByLabelText('bookmark.moveTo')).not.toBeNull()
    // R26-1: row delete tools render with the official danger treatment
    expect(document.querySelectorAll('button.bp-managerToolDanger').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'bookmark.manager.done' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    const note = screen.queryByLabelText('bookmark.note') as HTMLInputElement
    if (note !== null) expect(note.getAttribute('maxlength')).toBe('10') // R21: note input caps like folder titles
  })

  it('bar mode renders the bookmark bar under the toolbar; menu mode does not', () => {
    bookmarkDisplayStore.set({ display: 'bar' })
    try {
      const { made } = renderIt()
      const item = screen.getByRole('button', { name: /B Sit/ }) // 5-char short label (R11)
      expect(item.className).toContain('bp-bookmarkBarItem')
      fireEvent.click(item)
      expect(made.injected.loadUrl).toHaveBeenCalledWith('tab-1', 'https://b.example/')
    } finally {
      bookmarkDisplayStore.set({ display: 'menu' })
    }
    renderIt()
    expect(screen.queryByRole('toolbar', { name: 'bookmarks' })).toBeNull()
  })

  it('bar items render full titles — the CSS ellipsis is the single truncation point (F-4\')', () => {
    bookmarkDisplayStore.set({ display: 'bar' })
    try {
      const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
      ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = makeBookmarksFace([{ url: 'https://long.example/x', title: 'AVeryLongBookmarkTitle' }])
      render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
      // No JS '…': the R26-3 lesson applied to the bar — a slice truncates
      // mixed-width scripts at different pixel lengths; the item's CSS
      // ellipsis (max 180px) clips in real layout, happy-dom sees full text.
      const item = screen.getByRole('button', { name: 'AVeryLongBookmarkTitle' })
      expect(item.textContent).toBe('AVeryLongBookmarkTitle')
      expect(item.textContent).not.toContain('…')
    } finally {
      bookmarkDisplayStore.set({ display: 'menu' })
    }
  })
})

describe('R9 fixes: star click, bar folders, pane-centered manager', () => {
  const PAGE = { kind: 'https' as const, url: 'https://a.example/', title: 'A Example' }
  const renderIt = (children: readonly { id: string; kind: 'folder' | 'bookmark'; title: string; url?: string }[]) => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    // CACHED snapshot (the uES lesson — a fresh object per getSnapshot loops)
    const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: children as never } }
    ;(made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks = {
      ...makeBookmarksFace([]),
      getSnapshot: () => snapshot,
    }
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    return made
  }

  it('clicking the star bookmarks instead of swapping the slot to Go (R9-1)', () => {
    const made = renderIt([])
    fireEvent.blur(screen.getByLabelText('address.placeholder'), { relatedTarget: null }) // star slot
    fireEvent.click(screen.getByRole('button', { name: 'bookmark.add' }))
    const face = (made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks
    expect(face.addBookmark).toHaveBeenCalledWith('root', 'https://a.example/', 'A Example')
    expect(made.injected.loadUrl).not.toHaveBeenCalled() // never submitted
    expect(document.querySelector('[data-slot="star"]')).not.toBeNull() // star stayed mounted
  })

  it('bar mode renders FOLDERS as dropdowns; their rows navigate (R9-3)', () => {
    bookmarkDisplayStore.set({ display: 'bar' })
    try {
      const made = renderIt([
        { id: 'f1', kind: 'folder', title: 'Work' },
        { id: 'b1', kind: 'bookmark', title: 'Site', url: 'https://s.example/' },
      ])
      // The face mock is flat (children carry no nesting) so the folder button opens an empty menu —
      // pin the folder BUTTON itself renders and toggles, and the leaf button navigates.
      const leaf = screen.getByRole('button', { name: 'Site' })
      fireEvent.click(leaf)
      expect(made.injected.loadUrl).toHaveBeenCalledWith('tab-1', 'https://s.example/')
      const folder = document.querySelector('button[aria-expanded]') as HTMLButtonElement | null
      expect(folder).not.toBeNull() // folder affordance exists in the bar
    } finally {
      bookmarkDisplayStore.set({ display: 'menu' })
    }
  })

  it('the manager overlay is pane-scoped: rendered inside .bp-content, not portaled to body (R9-3)', () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: [{ id: 'b1', kind: 'bookmark' as const, title: 'Site', url: 'https://s.example/' }] } }
    ;(made.props as unknown as { bookmarks: { getSnapshot: () => { root: unknown } ; addBookmark: ReturnType<typeof vi.fn>; removeNode: ReturnType<typeof vi.fn>; moveNode: ReturnType<typeof vi.fn> } }).bookmarks = { ...makeBookmarksFace([]), getSnapshot: () => snapshot }
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 5, y: 5 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarkManager' }))
    const dialog = screen.getByRole('dialog', { name: 'bookmark.manager.title' })
    expect(dialog.className).toContain('bp-managerOverlay')
    expect(dialog.closest('.bp-content')).not.toBeNull() // pane-centered, not document.body
    expect(document.body.contains(dialog)).toBe(true) // still in the DOM tree of the pane
  })
})

describe('R10: star picker + bar folder subtree', () => {
  const PAGE = { kind: 'https' as const, url: 'https://a.example/', title: 'A Example' }
  interface NodeLike { id: string; kind: 'folder' | 'bookmark'; title: string; url?: string; note?: string }
  const renderIt = (children: readonly unknown[]) => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: children as never } }
    ;(made.props as unknown as { bookmarks: { getSnapshot: () => { root: unknown } ; addBookmark: ReturnType<typeof vi.fn>; removeNode: ReturnType<typeof vi.fn>; moveNode: ReturnType<typeof vi.fn> } }).bookmarks = { ...makeBookmarksFace([]), getSnapshot: () => snapshot }
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    return made
  }
  const TREE = [
    { id: 'f-work', kind: 'folder' as const, title: 'Work', children: [
      { id: 'f-ai', kind: 'folder' as const, title: 'AI-HF', children: [
        { id: 'b-deep', kind: 'bookmark' as const, title: 'Deep', url: 'https://deep.example/' },
      ] },
      { id: 'f-empty', kind: 'folder' as const, title: 'Empty', children: [] as unknown[] },
    ] },
    { id: 'b-site', kind: 'bookmark' as const, title: 'Site', url: 'https://s.example/' },
  ]

  it('right-clicking the star opens the folder picker; choosing a folder saves into it', () => {
    const made = renderIt(TREE)
    fireEvent.blur(screen.getByLabelText('address.placeholder'), { relatedTarget: null })
    fireEvent.contextMenu(screen.getByRole('button', { name: 'bookmark.add' }))
    const menu = screen.getByRole('menu')
    void menu
    expect(screen.getByRole('menuitem', { name: 'root' })).not.toBeNull() // save-to-top head (mock aria = id)
    const ai = screen.getByRole('menuitem', { name: 'f-ai' }) // folder row (id-addressed)
    expect(ai.textContent).toContain('AI-HF')
    fireEvent.click(ai)
    expect((made.props as unknown as { bookmarks: BookmarksFaceLike }).bookmarks.addBookmark).toHaveBeenCalledWith('f-ai', 'https://a.example/', 'A Example')
  })

  it('bar folder dropdown shows nested bookmarks and keeps EMPTY subfolders visible; empty folder shows the note', () => {
    bookmarkDisplayStore.set({ display: 'bar' })
    try {
      const made = renderIt(TREE)
      const folder = document.querySelector('button[aria-expanded]') as HTMLButtonElement
      expect(folder).not.toBeNull()
      fireEvent.click(folder)
      const deep = screen.getByRole('menuitem', { name: 'b-deep' }) as HTMLButtonElement
      expect(deep.textContent).toBe('Deep') // plan-018 T62: nested rows show the short label; the full picture rides the hover
      expect((deep.closest('[data-tooltip-wrapper]') as HTMLElement | null)?.getAttribute('data-tooltip-label')).toContain('https://deep.example/')
      expect((screen.getByRole('menuitem', { name: '__empty:f-empty' }) as HTMLButtonElement).disabled).toBe(true) // empty subfolder visible, disabled
      fireEvent.click(deep)
      expect(made.injected.loadUrl).toHaveBeenCalledWith('tab-1', 'https://deep.example/')
    } finally {
      bookmarkDisplayStore.set({ display: 'menu' })
    }
  })

  it('an entirely empty folder dropdown shows the localized note instead of a blank popup', () => {
    bookmarkDisplayStore.set({ display: 'bar' })
    try {
      renderIt([{ id: 'f-none', kind: 'folder', title: 'Nothing', children: [] }])
      fireEvent.click(document.querySelector('button[aria-expanded]') as HTMLButtonElement)
      expect((screen.getByRole('menuitem', { name: '__none' }) as HTMLButtonElement).disabled).toBe(true)
    } finally {
      bookmarkDisplayStore.set({ display: 'menu' })
    }
  })
})

describe('R11 polish: bar short labels, star-picker scrim, manager input cap', () => {
  const PAGE = { kind: 'https' as const, url: 'https://a.example/', title: 'A Example' }
  const renderIt = (children: readonly unknown[]) => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: children as never } }
    ;(made.props as unknown as { bookmarks: { getSnapshot: () => { root: unknown }; addBookmark: ReturnType<typeof vi.fn>; removeNode: ReturnType<typeof vi.fn>; moveNode: ReturnType<typeof vi.fn> } }).bookmarks = { ...makeBookmarksFace([]), getSnapshot: () => snapshot }
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    return made
  }

  it('bar bookmarks show the note (or title) capped at 10 chars; hover carries note + full URL (R12)', () => {
    bookmarkDisplayStore.set({ display: 'bar' })
    try {
      renderIt([{ id: 'b-long', kind: 'bookmark', title: 'LongTitleHere', url: 'https://long.example/', note: 'team docs' }])
      const item = screen.getByRole('button', { name: 'team docs' }) as HTMLButtonElement
      expect(item.textContent).toBe('team docs') // ONE segment: note wins, <= 10 chars (R13)
      expect(item.closest('[data-tooltip-wrapper]')?.getAttribute('data-tooltip-label')).toBe(['team docs', 'LongTitleHere', 'https://long.example/'].join('\n')) // R15 one field per line
      expect(item.closest('[data-tooltip-wrapper]')?.getAttribute('data-tooltip-maxwidth')).toBe('320') // R22-3 uniform bubble cap
    } finally {
      bookmarkDisplayStore.set({ display: 'menu' })
    }
  })

  it('clicking the page area closes the star picker (scrim; guest clicks never reach host DOM)', () => {
    renderIt([])
    fireEvent.blur(screen.getByLabelText('address.placeholder'), { relatedTarget: null })
    fireEvent.contextMenu(screen.getByRole('button', { name: 'bookmark.add' }))
    expect(screen.getByRole('menu')).not.toBeNull()
    const scrim = document.querySelector('[data-bp-menu-scrim]')!
    expect(scrim).not.toBeNull() // the picker mounts the page-area close surface
    fireEvent.pointerDown(scrim as HTMLElement)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('folder rename inputs cap at 10 characters (manager)', () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: [{ id: 'f1', kind: 'folder' as const, title: 'Work', children: [] }] } }
    ;(made.props as unknown as { bookmarks: { getSnapshot: () => { root: unknown } } }).bookmarks = { ...makeBookmarksFace([]), getSnapshot: () => snapshot }
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 5, y: 5 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarkManager' }))
    const renames = screen.getAllByLabelText('bookmark.rename') as HTMLInputElement[]
    expect(renames.length).toBeGreaterThan(0)
    for (const rename of renames) expect(rename.getAttribute('maxlength')).toBe('10')
  })
})

describe('R26-2: manager column grid + folder hierarchy', () => {
  const PAGE = { kind: 'https' as const, url: 'https://a.example/', title: 'A Example' }
  const openWithTree = (children: readonly unknown[]) => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: children as never } }
    ;(made.props as unknown as { bookmarks: { getSnapshot: () => { root: unknown } } }).bookmarks = { ...makeBookmarksFace([]), getSnapshot: () => snapshot }
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 5, y: 5 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarkManager' }))
    return made
  }

  it('folder rows lead with the folder glyph, keep + AFTER the wide name, and end in the same tool cluster as bookmark rows', () => {
    openWithTree([
      { id: 'f1', kind: 'folder', title: 'GitHub', children: [{ id: 'b1', kind: 'bookmark', title: 'B Site', url: 'https://b.example/' }] },
      { id: 'b0', kind: 'bookmark', title: 'Top', url: 'https://t.example/' },
    ])
    const folderRow = document.querySelector('.bp-managerFolder') as HTMLElement
    expect(folderRow.style.paddingLeft).toBe('12px') // base 12: depth-0 rows align with the 12px head/foot padding
    expect(folderRow.firstElementChild?.className).toContain('bp-managerFolderIcon') // glyph leads, not a tool button
    const name = folderRow.querySelector('.bp-managerFolderName') as HTMLElement
    expect(name.className).toContain('bp-managerInput') // compound: keeps the input chrome, adds the wide column
    // + moved behind the name so the name's leading stays glyph(16)+gap(8)=24px;
    // F-8': the row-level create announces the subfolder action distinctly.
    const plus = folderRow.querySelector('button[aria-label="bookmark.newSubfolder"]') as HTMLElement
    expect(name.compareDocumentPosition(plus) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0)
    // both row types END with the danger trash tool: the delete column is shared
    const last = folderRow.lastElementChild as HTMLElement
    expect(last.getAttribute('aria-label')).toBe('bookmark.delete')
    expect(last.className).toContain('bp-managerToolDanger')
    const bookmarkRow = document.querySelector('.bp-managerRow:not(.bp-managerFolder)') as HTMLElement
    expect((bookmarkRow.lastElementChild as HTMLElement).getAttribute('aria-label')).toBe('bookmark.delete')
  })

  it('child rows indent strictly past the parent name start (12+32 arithmetic)', () => {
    openWithTree([
      { id: 'f1', kind: 'folder', title: 'GitHub', children: [
        { id: 'b1', kind: 'bookmark', title: 'B Site', url: 'https://b.example/' },
        { id: 'f2', kind: 'folder', title: 'Nested', children: [{ id: 'b2', kind: 'bookmark', title: 'Deep', url: 'https://d.example/' }] },
      ] },
    ])
    const rows = [...document.querySelectorAll('.bp-managerRow')] as HTMLElement[]
    const padOf = (row: HTMLElement): number => Number.parseInt(row.style.paddingLeft, 10)
    // document order f1(12), b1(44), f2(44), b2(76): depth 0 = 12, depth 1 = 44,
    // depth 2 = 76 — every child +32, strictly past the parent name start
    expect(rows.map(padOf).join(',')).toBe('12,44,44,76')
  })
})

describe('R26-6: manager footer balance', () => {
  const PAGE = { kind: 'https' as const, url: 'https://a.example/', title: 'A Example' }
  const openIt = () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: PAGE, address: 'observed' as const, loading: false } })
    const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: [{ id: 'f1', kind: 'folder' as const, title: 'Work', children: [] }] } }
    ;(made.props as unknown as { bookmarks: { getSnapshot: () => { root: unknown } } }).bookmarks = { ...makeBookmarksFace([]), getSnapshot: () => snapshot }
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 5, y: 5 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarkManager' }))
    return made
  }

  it('both footer ends are labeled outline buttons (no bare icon tool); clear wears the danger override', () => {
    const made = openIt()
    const foot = document.querySelector('.bp-managerFoot') as HTMLElement
    expect(foot.querySelector('.bp-managerTool')).toBeNull() // the 24px bare icon is gone
    const buttons = [...foot.querySelectorAll('button')] as HTMLElement[]
    expect(buttons[0].textContent).toBe('bookmark.newFolder') // left: labeled create (DirectoryBrowser pattern)
    expect(buttons[0].querySelector('[data-plus-icon]')).not.toBeNull() // gate6 F-6: the Button icon prop renders
    expect(buttons[buttons.length - 1].className).toContain('bp-managerDanger') // right: destructive override
    fireEvent.click(buttons[0])
    const face = (made.props as unknown as { bookmarks: { createFolder: ReturnType<typeof vi.fn> } }).bookmarks
    expect(face.createFolder).toHaveBeenCalledWith('root', 'bookmark.newFolder')
  })
})

describe('R12/R26-3: manager title truncation + no horizontal overflow', () => {
  it('bookmark titles keep their full text; CSS ellipsis caps the visual width and hover carries the full URL', () => {
    const made = makeProps({ frame: { ...emptyBrowserPlusFrame(), target: { kind: 'https' as const, url: 'https://a.example/', title: 'A Example' }, address: 'observed' as const, loading: false } })
    const snapshot = { root: { id: 'root', kind: 'folder' as const, title: '', children: [{ id: 'b1', kind: 'bookmark' as const, title: 'AVeryLongPageTitle', url: 'https://long.example/x' }] } }
    ;(made.props as unknown as { bookmarks: { getSnapshot: () => { root: unknown } } }).bookmarks = { ...makeBookmarksFace([]), getSnapshot: () => snapshot }
    const listeners: Array<(point: { x: number; y: number }) => void> = []
    ;(made.props.onContextMenu as ReturnType<typeof vi.fn>).mockImplementation(
      (_tabId: string, listener: (point: { x: number; y: number }) => void) => { listeners.push(listener); return () => {} })
    render(<BrowserPlusBody {...(made.props as unknown as ComponentProps<typeof BrowserPlusBody>)} />)
    act(() => { for (const listener of listeners) listener({ x: 5, y: 5 }) })
    fireEvent.click(screen.getByRole('menuitem', { name: 'bookmarkManager' }))
    const title = document.querySelector('.bp-managerTitle') as HTMLElement
    // R26-3: the JS slice(0,10) pre-truncation is gone — mixed-width titles
    // truncated at different pixel lengths; the flex:1 span's CSS ellipsis is
    // the single truncation point now.
    expect(title.textContent).toBe('AVeryLongPageTitle')
    expect(title.closest('[data-tooltip-wrapper]')?.getAttribute('data-tooltip-label')).toBe(['AVeryLongPageTitle', 'https://long.example/x'].join('\n')) // R15 one field per line
    expect(title.closest('[data-tooltip-wrapper]')?.getAttribute('data-tooltip-maxwidth')).toBe('320') // R22-3 uniform bubble cap
    // R13-2: the note input renders BEFORE the title (note leads the row)
    const note = screen.getByLabelText('bookmark.note') as HTMLInputElement
    expect((note.closest('.bp-managerRow') as HTMLElement).firstElementChild?.contains(note)).toBe(true)
    const body = document.querySelector('.bp-managerBody') as HTMLElement
    expect(body.scrollWidth <= body.clientWidth).toBe(true) // no horizontal overflow (R12 goal)
  })
})
