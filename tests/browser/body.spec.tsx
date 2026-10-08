// Body component spec (plan R2): official-parity chrome face — controls,
// disabled states, unknown state, failure/alert strips, restore overlay,
// submit wiring, and the mount effect's dependency set.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type { TabId } from '@deepseek-ai/dsh-client-ui-dockkit'
// The npm ui-primitives build targets bundlers (bare imports + css modules);
// mock the six consumed faces for node-resolved component specs.
vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  Button: (props: { children?: unknown }) => props.children,
  Tooltip: (props: { children?: unknown }) => props.children,
  IconChevronLeftOutlineRegular: () => null,
  IconChevronRightOutlineRegular: () => null,
  IconLinkOutlineRegular: () => null,
  IconRefreshOutlineRegular: () => null,
  IconRightUpOutlineRegular: () => null,
}))
import { BrowserPlusBody } from '../../src/client/view/BrowserPlusBody.tsx'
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

function makeProps(state: State = {}, saved?: BrowserPlusTabState, params?: { url: string }) {
  const tab = makeTab(params)
  const snapshot: BrowserPlusControllerState = {
    frame: state.frame ?? emptyBrowserPlusFrame(),
    restoreTarget: state.restoreTarget,
    addressFailure: state.addressFailure,
    addressRevision: state.addressRevision ?? 0,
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
})
