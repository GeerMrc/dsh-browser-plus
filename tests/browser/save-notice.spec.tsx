// Save-outcome feedback spec (T48, official ui-settings-session-log
// upload-preference paradigm): the TranslateSaveNotice state machine
// (busy/notice/sequence) and the shell-overlay toast that survives the
// settings panel. Section-level busy/blur wiring lives in settings.spec.tsx.
import { describe, expect, it, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import type { ComponentProps } from 'react'
vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  Toast: (props: { text: string; tone?: string; onDone: () => void }) => (
    <div data-testid="bp-toast" data-tone={props.tone ?? ''}>
      {props.text}
      <button type="button" data-testid="bp-toast-done" onClick={props.onDone} />
    </div>
  ),
}))
import { TranslateSaveNotice } from '../../src/client/save-notice.ts'
import { BrowserPlusSaveToast } from '../../src/client/view/BrowserPlusSettings.tsx'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import type { BrowserPlusHostConfig } from '../../src/index.ts'

afterEach(cleanup)

/** Minimal ConfigForm double: the notice only reads mutate's settlement. */
const formWith = (mutate: ReturnType<typeof vi.fn>): ConfigForm<BrowserPlusHostConfig> =>
  ({ mutate }) as unknown as ConfigForm<BrowserPlusHostConfig>

/** One set-op so every case reads as "the user changed one field". */
const setOp = (field: string, value: unknown) => [{ op: 'set', path: ['translate', field], value }]

describe('TranslateSaveNotice (T48 state machine, official upload-preference shape)', () => {
  it('publishes busy during the flight, then saved + sequence 1 on acceptance', async () => {
    let settle: (accepted: boolean) => void = () => {}
    const mutate = vi.fn(() => new Promise<boolean>(resolve => { settle = resolve }))
    const save = new TranslateSaveNotice(formWith(mutate))
    const flight = save.commit(setOp('enabled', false))
    expect(save.state.getSnapshot()).toEqual({ busy: true, notice: null, sequence: 0 })
    settle(true)
    await flight
    expect(save.state.getSnapshot()).toEqual({ busy: false, notice: 'saved', sequence: 1 })
    expect(mutate).toHaveBeenCalledWith(setOp('enabled', false))
  })

  it('a Host refusal (mutate resolves false) publishes failed', async () => {
    const save = new TranslateSaveNotice(formWith(vi.fn(async () => false)))
    await save.commit(setOp('mode', 'bilingual'))
    expect(save.state.getSnapshot()).toEqual({ busy: false, notice: 'failed', sequence: 1 })
  })

  it('a transport failure (mutate rejects) publishes failed, not an unhandled rejection', async () => {
    const save = new TranslateSaveNotice(formWith(vi.fn(async () => { throw new Error('ERR_FAILED') })))
    await save.commit(setOp('deeplKey', 'k-1'))
    expect(save.state.getSnapshot()).toEqual({ busy: false, notice: 'failed', sequence: 1 })
  })

  it('drops a write attempted while busy (rows are disabled then; belt and braces)', async () => {
    let settle: (accepted: boolean) => void = () => {}
    const mutate = vi.fn(() => new Promise<boolean>(resolve => { settle = resolve }))
    const save = new TranslateSaveNotice(formWith(mutate))
    const first = save.commit(setOp('provider', 'deepl'))
    await save.commit(setOp('mode', 'bilingual'))
    expect(mutate).toHaveBeenCalledTimes(1)
    settle(true)
    await first
  })

  it('a new flight clears the notice during flight and republishes with sequence 2', async () => {
    let settleSecond: (accepted: boolean) => void = () => {}
    const mutate = vi.fn()
      .mockResolvedValueOnce(true)
      .mockImplementationOnce(() => new Promise<boolean>(resolve => { settleSecond = resolve }))
    const save = new TranslateSaveNotice(formWith(mutate))
    await save.commit(setOp('enabled', false))
    const flight = save.commit(setOp('targetLanguage', 'ja'))
    expect(save.state.getSnapshot()).toEqual({ busy: true, notice: null, sequence: 1 })
    settleSecond(true)
    await flight
    expect(save.state.getSnapshot()).toEqual({ busy: false, notice: 'saved', sequence: 2 })
  })

  it('dismiss clears the notice and leaves busy/sequence untouched', async () => {
    const save = new TranslateSaveNotice(formWith(vi.fn(async () => true)))
    await save.commit(setOp('enabled', true))
    save.dismiss()
    expect(save.state.getSnapshot()).toEqual({ busy: false, notice: null, sequence: 1 })
  })
})

/** Mutable hook fake: the renderer binds the store; tests bind this object. */
function toastHarness(initial: { busy: boolean; notice: 'saved' | 'failed' | null; sequence: number }) {
  const state = { ...initial }
  return {
    state,
    useMutation: <S,>(select: (snapshot: typeof state) => S): S => select(state),
    dismiss: vi.fn(),
    t: (key: string) => key,
  }
}

describe('BrowserPlusSaveToast (T48, shell.overlay entry)', () => {
  it('renders nothing while no notice stands', () => {
    const props = toastHarness({ busy: false, notice: null, sequence: 0 })
    const output = render(<BrowserPlusSaveToast {...(props as unknown as ComponentProps<typeof BrowserPlusSaveToast>)} />)
    expect(output.container.firstChild).toBeNull()
  })

  it('saved renders the official Toast with tone success and the saved copy', () => {
    const props = toastHarness({ busy: false, notice: 'saved', sequence: 1 })
    render(<BrowserPlusSaveToast {...(props as unknown as ComponentProps<typeof BrowserPlusSaveToast>)} />)
    const toast = screen.getByTestId('bp-toast')
    expect(toast.getAttribute('data-tone')).toBe('success')
    expect(toast.textContent).toContain('settings.feedback.saved')
  })

  it('failed renders without the success tone and with the failed copy', () => {
    const props = toastHarness({ busy: false, notice: 'failed', sequence: 1 })
    render(<BrowserPlusSaveToast {...(props as unknown as ComponentProps<typeof BrowserPlusSaveToast>)} />)
    const toast = screen.getByTestId('bp-toast')
    expect(toast.getAttribute('data-tone')).toBe('')
    expect(toast.textContent).toContain('settings.feedback.failed')
  })

  it('onDone fires dismiss (Toast self-unmounts through the owner callback)', () => {
    const props = toastHarness({ busy: false, notice: 'saved', sequence: 1 })
    render(<BrowserPlusSaveToast {...(props as unknown as ComponentProps<typeof BrowserPlusSaveToast>)} />)
    fireEvent.click(screen.getByTestId('bp-toast-done'))
    expect(props.dismiss).toHaveBeenCalledTimes(1)
  })

  it('a repeated save remounts the banner (key=sequence restarts hold+fade)', () => {
    const props = toastHarness({ busy: false, notice: 'saved', sequence: 1 })
    const output = render(<BrowserPlusSaveToast {...(props as unknown as ComponentProps<typeof BrowserPlusSaveToast>)} />)
    const first = screen.getByTestId('bp-toast')
    props.state.sequence = 2
    output.rerender(<BrowserPlusSaveToast {...(props as unknown as ComponentProps<typeof BrowserPlusSaveToast>)} />)
    const second = screen.getByTestId('bp-toast')
    expect(second).not.toBe(first)
  })
})
