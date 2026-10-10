// Workspace storage-key resolution (plan R3): three states from the official
// semantics — ready+grouped → cwd:<path>, ready+ungrouped → session:<id>,
// not-ready → subscription wait with abort rejection.
import { describe, expect, it, vi } from 'vitest'
import type { WorkspaceSource } from '@deepseek-ai/dsh-api-workspace-controller/client'
import { browserPlusWorkspace } from '../../src/client/electron/workspace.ts'

interface Snapshot {
  readonly phase: 'pending' | 'ready'
  readonly items: ReadonlyArray<{ readonly path: string; readonly sessionIds: readonly string[] }>
}

function makeSource(snapshot: Snapshot): WorkspaceSource & { push: (next: Snapshot) => void } {
  const listeners = new Set<() => void>()
  let current = snapshot
  return {
    push: (next: Snapshot) => { current = next; for (const fn of listeners) fn() },
    getSnapshot: () => current,
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } },
  } as unknown as WorkspaceSource & { push: (next: Snapshot) => void }
}

const SIGNAL = new AbortController().signal

describe('browserPlusWorkspace (three states)', () => {
  it('ready + grouped session resolves to cwd:<workspace path>', async () => {
    const source = makeSource({ phase: 'ready', items: [{ path: '/repo/main', sessionIds: ['s1'] }] })
    await expect(browserPlusWorkspace(source, 's1', SIGNAL)).resolves.toBe('cwd:/repo/main')
  })

  it('ready + ungrouped session resolves to session:<id>', async () => {
    const source = makeSource({ phase: 'ready', items: [{ path: '/repo/other', sessionIds: ['s2'] }] })
    await expect(browserPlusWorkspace(source, 's1', SIGNAL)).resolves.toBe('session:s1')
  })

  it('not ready waits for the ready push, then resolves', async () => {
    const source = makeSource({ phase: 'pending', items: [] })
    const promise = browserPlusWorkspace(source, 's1', SIGNAL)
    source.push({ phase: 'ready', items: [{ path: '/repo/late', sessionIds: ['s1'] }] })
    await expect(promise).resolves.toBe('cwd:/repo/late')
  })

  it('abort while waiting rejects with the signal reason', async () => {
    const source = makeSource({ phase: 'pending', items: [] })
    const ac = new AbortController()
    const promise = browserPlusWorkspace(source, 's1', ac.signal)
    const reason = new Error('gone')
    queueMicrotask(() => ac.abort(reason))
    await expect(promise).rejects.toBe(reason)
  })
})

describe('isolated agent profiles (plan-015 T53)', () => {
  it('the isolated flag prefixes the workspace key with agent: (separate host partition)', async () => {
    const ready = makeSource({ phase: 'ready', items: [{ path: '/w', sessionIds: ['s1'] }] })
    const normal = await browserPlusWorkspace(ready as never, 's1', new AbortController().signal)
    const isolated = await browserPlusWorkspace(ready as never, 's1', new AbortController().signal, true)
    expect(normal).toBe('cwd:/w')
    expect(isolated).toBe('agent:cwd:/w')
    const ungrouped = await browserPlusWorkspace(makeSource({ phase: 'ready', items: [] }) as never, 's9', new AbortController().signal, true)
    expect(ungrouped).toBe('agent:session:s9')
  })
})
