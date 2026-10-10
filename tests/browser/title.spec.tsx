// Title component spec (plan R3): icon + target title sync + tab.title fallback.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import type { TabId } from '@deepseek-ai/dsh-client-ui-dockkit'
vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  IconGlobeOutlineRegular: () => null,
}))
import { BrowserPlusTitle } from '../../src/client/view/BrowserPlusTitle.tsx'
import { browserPlusAddressCheckpoint, type BrowserPlusTabState } from '../../src/client/browser/persistence.ts'

function renderTitle(saved?: BrowserPlusTabState) {
  const tab = { id: 'tab-1' as TabId, title: 'Fallback title', signal: new AbortController().signal, navigation: { params: undefined }, actions: { openTab: vi.fn(), bindCommands: vi.fn(() => () => {}) } }
  const props = {
    useTabInfo: () => ({ tab }),
    useStore: (selector: (state: { byTab: Record<string, BrowserPlusTabState> }) => unknown) => selector({ byTab: saved === undefined ? {} : { 'tab-1': saved } }),
  }
  render(<BrowserPlusTitle {...(props as unknown as Parameters<typeof BrowserPlusTitle>[0])} />)
  return tab
}

afterEach(cleanup)

describe('BrowserPlusTitle (R3)', () => {
  it('shows the saved target title when a checkpoint exists', () => {
    const saved = browserPlusAddressCheckpoint({ kind: 'https', url: 'https://x.example/', title: 'Saved Title' }, 1)
    renderTitle(saved)
    expect(screen.getByText('Saved Title')).not.toBeNull()
  })

  it('falls back to the tab title without a checkpoint', () => {
    renderTitle(undefined)
    expect(screen.getByText('Fallback title')).not.toBeNull()
  })

  it('an isolated tab renders the agent badge (plan-015 T53)', () => {
    const saved = { ...browserPlusAddressCheckpoint({ kind: 'https', url: 'https://x.example/', title: 'Agent Page' }, 1), isolated: true }
    renderTitle(saved)
    expect(screen.getByText('Agent Page')).not.toBeNull()
    expect(document.querySelector('.bp-titleBadge')).not.toBeNull()
  })
})
