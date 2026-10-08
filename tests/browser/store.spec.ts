// TabState + checkpoint + store actions (plan R2). Ground truth: DSH
// BrowserPersistence.ts + store.ts; persistence key is our own namespace.
import { describe, expect, it } from 'vitest'
import {
  browserPlusAddressCheckpoint,
  currentBrowserPlusTarget,
  type BrowserPlusTabState,
} from '../../src/client/browser/persistence.ts'
import { createBrowserPlusStore } from '../../src/client/browser/store.ts'
import type { TabId } from '@deepseek-ai/dsh-client-ui-dockkit'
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

describe('store (engine handle: create -> baked actions + snapshot)', () => {
  it('replace writes the tab slot and forget removes only that tab', () => {
    const instance = createBrowserPlusStore().create('spec')
    const other = browserPlusAddressCheckpoint({ kind: 'https', url: 'https://other.example/', title: 'other.example' }, 1)
    instance.actions.replace('tab-a' as TabId, other)
    instance.actions.replace('tab-b' as TabId, browserPlusAddressCheckpoint(target, 2))
    expect(Object.keys(instance.getSnapshot().byTab).sort()).toEqual(['tab-a', 'tab-b'])
    instance.actions.forget('tab-a' as TabId)
    expect(Object.keys(instance.getSnapshot().byTab)).toEqual(['tab-b'])
  })

  it('declares our own persistence key (not the official one)', () => {
    expect(createBrowserPlusStore().spec.persist).toBe('dsh.browser.plus.v1')
  })
})
