// Host entry spec (plan R5): the Loader-row host face is a no-op apply stub
// (ADR-004; the translation service lands in P3).
import { describe, expect, it } from 'vitest'
import * as host from '../src/index.ts'

describe('host entry (apply.host face)', () => {
  it('exports a no-op apply and takes no context', () => {
    expect(typeof host.apply).toBe('function')
    expect((host.apply as () => void)()).toBeUndefined()
  })
})
