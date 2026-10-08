// Frame contract face (plan R5): idle state shape and state-field invariants.
import { describe, expect, it } from 'vitest'
import { emptyBrowserPlusFrame } from '../../src/client/browser/frame.ts'

describe('emptyBrowserPlusFrame', () => {
  it('is the idle state before any page has been requested', () => {
    expect(emptyBrowserPlusFrame()).toEqual({
      target: undefined, address: 'empty', loading: false,
      canGoBack: false, canGoForward: false, error: undefined, sandboxEnabled: undefined,
    })
  })

  it('returns a fresh object each call (no shared mutable state)', () => {
    expect(emptyBrowserPlusFrame()).not.toBe(emptyBrowserPlusFrame())
  })
})
