// TabState + checkpoint + store actions (plan R2). Ground truth: DSH
// BrowserPersistence.ts + store.ts; persistence key is our own namespace.
import { describe, expect, it } from 'vitest'
import {
  browserPlusAddressCheckpoint,
  currentBrowserPlusTarget,
  type BrowserPlusTabState,
} from '../../src/client/browser/persistence.ts'
import { createBrowserPlusStore } from '../../src/client/browser/store.ts'
import type { BrowserPlusTarget } from '../../src/client/browser/url.ts'

const target: BrowserPlusTarget = { kind: 'https', url: 'https://example.com/', title: 'example.com' }

describe('browserPlusAddressCheckpoint (single-entry checkpoint)', () => {
  it('builds a single-entry state wired to the revision', () => {
    expect(browserPlusAddressCheckpoint(target, 7)).toEqual({
      entries: [target], index: 0, request: { target, revision: 7 },
      navigation: { status: 'known', revision: 7 }, failure: undefined,
    } satisfies BrowserPlusTabState)
  })
})

describe('currentBrowserPlusTarget (restore-target read, tolerant)', () => {
  it('reads the selected entry', () => {
    expect(currentBrowserPlusTarget(browserPlusAddressCheckpoint(target, 1))).toEqual(target)
  })

  it('returns undefined for undefined state (rehydrate tolerance)', () => {
    expect(currentBrowserPlusTarget(undefined)).toBeUndefined()
  })

  it('returns undefined for a negative index', () => {
    const broken: BrowserPlusTabState = { entries: [], index: -1, request: undefined, navigation: { status: 'empty' }, failure: undefined }
    expect(currentBrowserPlusTarget(broken)).toBeUndefined()
  })
})

describe('store actions (replace / forget)', () => {
  it('replace writes the tab slot and forget removes only that tab', () => {
    const store = createBrowserPlusStore()
    const draft = { byTab: {} as Record<string, BrowserPlusTabState> }
    const other = browserPlusAddressCheckpoint({ kind: 'https', url: 'https://other.example/', title: 'other.example' }, 1)
    const actions = (store as unknown as { actions: Record<string, (draft: unknown, ...args: unknown[]) => void> }).actions
    actions.replace(draft, 'tab-a', other)
    actions.replace(draft, 'tab-b', browserPlusAddressCheckpoint(target, 2))
    expect(Object.keys(draft.byTab).sort()).toEqual(['tab-a', 'tab-b'])
    actions.forget(draft, 'tab-a')
    expect(Object.keys(draft.byTab)).toEqual(['tab-b'])
  })

  it('declares our own persistence key (not the official one)', () => {
    const described = JSON.stringify(createBrowserPlusStore())
    expect(described).toContain('dsh.browser.plus.v1')
    expect(described).not.toContain('dsh.sidebar-browser.v1')
  })
})
