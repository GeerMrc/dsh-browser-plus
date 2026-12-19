// Settings section spec (T23): section registration behind configForms
// whileServed gating, row rendering, the enabled toggle write path, and
// reset-to-defaults (unset) — ADR-009 skeleton per plan-004 R5.
import { describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach } from 'vitest'
vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  Button: (props: { children?: ReactNode; onClick?: () => void; disabled?: boolean }) =>
    <button type="button" disabled={props.disabled} onClick={props.onClick}>{props.children}</button>,
  // Mirrors the real primitive's shape: a wrap span carrying className, the
  // native input receiving the rest (E-8 metaclass — mock structure must
  // match the real component or wrap-level class assertions diverge).
  Input: (props: { type?: string; inputMode?: 'numeric' | 'decimal' | 'text'; className?: string; value?: string; 'aria-label'?: string; disabled?: boolean; onChange?: (event: { currentTarget: { value: string } }) => void; onBlur?: () => void }) =>
    <span className={props.className}>
      <input type={props.type ?? 'text'} inputMode={props.inputMode} aria-label={props['aria-label']} value={props.value ?? ''} disabled={props.disabled}
        onChange={(event) => { props.onChange?.({ currentTarget: { value: event.currentTarget.value } }) }} onBlur={props.onBlur} />
    </span>,
  Tooltip: (props: { children?: ReactNode; label?: unknown; shortcutKeys?: readonly string[] }) => (
    <span data-tooltip-wrapper="" data-tooltip-label={typeof props.label === 'string' ? props.label : undefined} data-tooltip-shortcut={props.shortcutKeys === undefined ? undefined : props.shortcutKeys.join('')}>{props.children as ReactNode}</span>
  ),
  IconQuestionOutlineRegular: () => <span className="info-icon" data-testid="info-icon" />,
  IconChevronDownOutlineRegular: () => null,
  SegmentedControl: (props: { id: string; label: string; value: string; options: readonly { value: string; label: string; disabled?: boolean }[]; onChange: (next: string) => void; disabled?: boolean }) => (
    <div role="tablist" aria-label={props.label}>
      {props.options.map(option => (
        <button key={option.value} type="button" role="tab" aria-selected={option.value === props.value}
          disabled={props.disabled || option.disabled} onClick={() => { props.onChange(option.value) }}>{option.label}</button>
      ))}
    </div>
  ),
  Switch: (props: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean }) =>
    <button type="button" role="switch" aria-label={props.label} aria-checked={props.checked ? 'true' as const : 'false' as const} disabled={props.disabled}
      onClick={() => { props.onChange(!props.checked) }} />,
}))
import { BrowserPlusSettingsSection } from '../../src/client/view/BrowserPlusSettings.tsx'
import { registerBrowserPlusSettings } from '../../src/client/settings.ts'

interface FormLike {
  getSnapshot: () => unknown
  subscribe: (listener: () => void) => () => void
  set: ReturnType<typeof vi.fn>
  unset: ReturnType<typeof vi.fn>
  mutate: ReturnType<typeof vi.fn>
}

const defaults = { translate: { enabled: true, autoTranslateOnLoad: false, mode: 'fulltext', targetLanguage: 'auto', provider: 'google-free', deeplKey: '' } }

/** ConfigFormSnapshot shape (ui-settings config-form-types): the component reads value/writable.
 * Snapshots must be cached references — useSyncExternalStore loops on fresh objects. */
const snapshotOf = (value: unknown) => ({ status: 'ready' as const, value, base: undefined, user: undefined, revision: 1, writable: true, mode: 'host' as const })

/**
 * Class-based fake mirroring the REAL ConfigFormController method shape:
 * prototype methods reading `this` (config-form.ts getSnapshot/subscribe).
 * A closure fake hides unbound-method-reference bugs — hotfix R4 passed
 * form.getSnapshot bare and crashed only against the real prototype-method
 * controller (E-8).
 */
class FakeConfigForm {
  private cached = snapshotOf(undefined)
  private readonly listeners = new Set<() => void>()
  readonly set = vi.fn()
  readonly unset = vi.fn()
  readonly mutate = vi.fn((_ops: readonly unknown[]): Promise<boolean> => Promise.resolve(true))
  constructor(value: unknown) { this.cached = snapshotOf(value) }
  getSnapshot(): unknown { return this.cached }
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
}

function makeForm(value: unknown = defaults): FakeConfigForm {
  return new FakeConfigForm(value)
}

/**
 * Shared section props: the write path rides form.mutate directly (feedback
 * is component-local per the websearch R7 paradigm — no shared store, no
 * shell overlay).
 */
const sectionProps = (form: FormLike, loadModels: () => Promise<readonly { value: string; label: string }[]> = async () => []) => ({
  close: vi.fn(),
  loadModels,
  t: (key: string, params?: Record<string, string>) => key + (params === undefined ? '' : JSON.stringify(params)),
  form,
})

afterEach(cleanup)

/** T58 fold cards render content only while open — expand both before asserting. */
const expandBoth = (): void => {
  const heads = document.querySelectorAll('button.bp-categoryHead')
  heads.forEach(head => fireEvent.click(head))
}


describe('settings section component (T23)', () => {
  function makeProps(form: FormLike) {
    return sectionProps(form, async () => [{ value: 'deepseek-official/deepseek-chat', label: 'DeepSeek · deepseek-chat' }])
  }

  it('renders the About row (version + description), the translate toggle, and the reset row', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(makeProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    expect(screen.getByText('settings.about.title')).not.toBeNull()
    expect(screen.getByText(/settings\.version/)).not.toBeNull()
    expect(screen.getByText('settings.translate.title')).not.toBeNull()
    expect(screen.getByText('settings.reset.title')).not.toBeNull()
  })

  it('the toggle reflects the served snapshot and writes through a multi-segment mutate op', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(makeProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const control = screen.getByRole('switch', { name: 'settings.translate.title' })
    expect(control.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(control)
    expect(form.mutate).toHaveBeenCalledWith([{ op: 'set', path: ['translate', 'enabled'], value: false  }])
  })

  it('reset unsets every known field atomically, restoring the frozen defaults', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(makeProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    fireEvent.click(screen.getByText('settings.reset.action'))
    const ops = (form.mutate.mock.calls[0]![0] as { op: string; path: string[] }[]).map(op => op.path.join('.')).sort()
    expect(ops).toEqual([
      'translate.autoTranslateOnLoad', 'translate.deeplKey', 'translate.enabled', 'translate.llmModel', 'translate.mode', 'translate.provider', 'translate.targetLanguage',
      'viewport.mobileHeight', 'viewport.mobileWidth', 'viewport.padHeight', 'viewport.padWidth', 'web.bookmarkDisplay',
    ])
  })

  it('re-renders when the served form publishes a new snapshot', () => {
    // Class shape mirrors the real controller's prototype methods (E-8
    // prevention clause: closure fakes hide this-binding defects).
    class ReRenderForm {
      private cached = snapshotOf(defaults)
      private readonly listeners = new Set<() => void>()
      readonly set = vi.fn()
      readonly unset = vi.fn()
      readonly mutate = vi.fn((ops: readonly { op: string; path: string[]; value?: unknown }[]): Promise<boolean> => {
        const op = ops[0]
        if (op?.op === 'set' && op.path.join('.') === 'translate.enabled') {
          this.cached = snapshotOf({ translate: { ...defaults.translate, enabled: op.value as boolean } })
        }
        return Promise.resolve(true)
      })
      getSnapshot(): unknown { return this.cached }
      subscribe(listener: () => void): () => void {
        this.listeners.add(listener)
        return () => { this.listeners.delete(listener) }
      }
      publish(): void { for (const listener of [...this.listeners]) listener() }
    }
    const form = new ReRenderForm()
    const listeners: Array<() => void> = []
    render(<BrowserPlusSettingsSection {...(makeProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const control = screen.getByRole('switch', { name: 'settings.translate.title' })
    fireEvent.click(control)
    act(() => { form.publish() })
    expect(screen.getByRole('switch', { name: 'settings.translate.title' }).getAttribute('aria-checked')).toBe('false')
  })
})

describe('settings section registration (T23, ADR-009)', () => {
  function makeLab() {
    const effects: Array<() => void> = []
    const lazyInjections: Array<[string[], (scope: unknown) => void]> = []
    const whileServedCalls: Array<{ readonly namespaces: readonly string[]; readonly register: () => () => void }> = []
    const slotInjects: Array<{ readonly name: string; readonly register: () => () => void }> = []
    const slotRegistrations: Array<Record<string, unknown>> = []
    const form = makeForm()
    const ctx = {
      effect: vi.fn((fn: () => void) => { effects.push(fn); return () => {} }),
      inject: vi.fn((names: string[], fn: (scope: unknown) => void) => { lazyInjections.push([names, fn]) }),
      configForms: {
        get: vi.fn(() => form),
        whileServed: vi.fn((namespaces: readonly string[], register: () => () => void) => {
          whileServedCalls.push({ namespaces, register })
          return () => {}
        }),
      },
      slots: {
        inject: vi.fn((name: string, register: () => () => void) => { slotInjects.push({ name, register }); return () => {} }),
        register: vi.fn((options: Record<string, unknown>) => { slotRegistrations.push(options); return () => {} }),
      },
    }
    return { ctx, effects, lazyInjections, whileServedCalls, slotInjects, slotRegistrations, form }
  }

  const runConfigForms = (lab: ReturnType<typeof makeLab>): void => {
    lab.lazyInjections.forEach(([names, fn]) => { if (names.includes('configForms')) fn(lab.ctx) })
  }

  it('gates the settings.section registration behind whileServed(["dsh-browser-plus"]) (official session-log paradigm; R7 removed the shell.overlay toast)', () => {
    const lab = makeLab()
    registerBrowserPlusSettings(lab.ctx as never, (key: string) => key)
    runConfigForms(lab)
    lab.effects.forEach(run => run())
    expect(lab.whileServedCalls).toHaveLength(1)
    expect(lab.whileServedCalls[0].namespaces).toEqual(['dsh-browser-plus'])
    expect(lab.slotInjects).toHaveLength(0) // gated until served — and no overlay seat anywhere
    lab.whileServedCalls[0].register()
    expect(lab.slotInjects.map(inject => inject.name)).toEqual(['settings.section']) // still zero overlay seats, even inside whileServed
    lab.slotInjects[0].register()
    // the inject face fetches the form for the patch-row-id namespace
    const face = (lab.slotRegistrations[0].inject as () => unknown)()
    expect(face).toBeDefined()
    expect(lab.ctx.configForms.get).toHaveBeenCalledWith('dsh-browser-plus')
  })

  it('registers with the ADR-009 identity (id browser-plus, order 17, localized label)', () => {
    const lab = makeLab()
    registerBrowserPlusSettings(lab.ctx as never, (key: string) => key)
    runConfigForms(lab)
    lab.effects.forEach(run => run())
    lab.whileServedCalls[0].register()
    lab.slotInjects[0].register()
    const options = lab.slotRegistrations[0]
    expect(options.name).toBe('settings.section')
    expect(options.id).toBe('browser-plus')
    expect(options.order).toBe(17)
    expect(options.locale).toBe('browserPlus')
    expect((options.label as () => string)()).toBe('settings.nav')
    const face = (options.inject as () => { form: FormLike })()
    expect(face.form).toBe(lab.form)
  })
})

describe('settings section component (T34 rows)', () => {
  function makeProps(form: FormLike) {
    return sectionProps(form, async () => [{ value: 'deepseek-official/deepseek-chat', label: 'DeepSeek · deepseek-chat' }])
  }

  it('renders the always-on rows; the key row appears only under deepl (T42)', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(makeProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    expect(screen.getByText('settings.translate.mode.title')).not.toBeNull()
    expect(screen.getByText('settings.translate.target.title')).not.toBeNull()
    expect(screen.getByText('settings.translate.provider.title')).not.toBeNull()
    // default provider (google-free) hides both conditional rows
    expect(screen.queryByText('settings.translate.key.title')).toBeNull()
    expect(screen.queryByText('settings.translate.model.title')).toBeNull()
  })

  it('the mode switcher reflects the snapshot and writes translate.mode', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(makeProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const bilingual = screen.getByRole('tab', { name: 'settings.translate.mode.bilingual' })
    fireEvent.click(bilingual)
    expect(form.mutate).toHaveBeenCalledWith([{ op: 'set', path: ['translate', 'mode'], value: 'bilingual'  }])
  })

  it('the target select reflects auto and writes a chosen explicit language', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(makeProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const select = screen.getByLabelText('settings.translate.target.title') as HTMLSelectElement
    expect(select.value).toBe('auto')
    fireEvent.change(select, { target: { value: 'ja' } })
    expect(form.mutate).toHaveBeenCalledWith([{ op: 'set', path: ['translate', 'targetLanguage'], value: 'ja'  }])
    expect(screen.getByText('language.ja')).not.toBeNull()
  })

  it('the provider select writes translate.provider; the key input commits translate.deeplKey on blur, not per keystroke (T48)', () => {
    const form = makeForm({ ...defaults, translate: { ...defaults.translate, provider: 'deepl' } })
    render(<BrowserPlusSettingsSection {...(makeProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const provider = screen.getByLabelText('settings.translate.provider.title') as HTMLSelectElement
    fireEvent.change(provider, { target: { value: 'deepl' } })
    expect(form.mutate).toHaveBeenCalledWith([{ op: 'set', path: ['translate', 'provider'], value: 'deepl'  }])
    const key = screen.getByLabelText('settings.translate.key.title') as HTMLInputElement
    fireEvent.change(key, { target: { value: 'k-1' } })
    // keystrokes stage locally — one Toast per committed value, never per keypress
    expect(form.mutate).toHaveBeenCalledTimes(1)
    fireEvent.blur(key)
    expect(form.mutate).toHaveBeenCalledTimes(2)
    expect(form.mutate).toHaveBeenLastCalledWith([{ op: 'set', path: ['translate', 'deeplKey'], value: 'k-1'  }])
  })



  it('reset clears all twelve fields (7 translate + 4 viewport + web display)', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(makeProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    fireEvent.click(screen.getByRole('button', { name: 'settings.reset.action' }))
    const fields = (form.mutate.mock.calls[0]![0] as { op: string; path: string[] }[]).map(op => op.path.join('.')).sort()
    expect(fields).toEqual([
      'translate.autoTranslateOnLoad', 'translate.deeplKey', 'translate.enabled', 'translate.llmModel', 'translate.mode', 'translate.provider', 'translate.targetLanguage',
      'viewport.mobileHeight', 'viewport.mobileWidth', 'viewport.padHeight', 'viewport.padWidth', 'web.bookmarkDisplay',
    ])
  })
})

describe('settings write path (hotfix R5/E-9: multi-segment mutate ops)', () => {
  /** Mirror of the host-side isVolatilePath (official settings/src/schema.ts:74-79):
   * walks schema.dict by path segment; a dotted single segment never resolves. */
  const isVolatilePath = (node: { meta?: { volatile?: boolean }; dict?: Record<string, unknown> }, path: readonly string[]): boolean => {
    if (node.meta?.volatile === true) return true
    const [key, ...rest] = path
    const child = key === undefined ? undefined : (node.dict as Record<string, { meta?: { volatile?: boolean }; dict?: Record<string, unknown> }> | undefined)?.[key]
    return child !== undefined && isVolatilePath(child, rest)
  }
  const schema = { dict: { translate: { dict: {
    enabled: { meta: { volatile: true } }, autoTranslateOnLoad: { meta: { volatile: true } },
    mode: { meta: { volatile: true } }, targetLanguage: { meta: { volatile: true } },
    provider: { meta: { volatile: true } }, deeplKey: { meta: { volatile: true } },
    llmModel: { meta: { volatile: true } },
  } } } }

  it('every control write is a mutate op with a multi-segment volatile path', () => {
    const form = makeForm({ ...defaults, translate: { ...defaults.translate, provider: 'deepl' } })
    render(<BrowserPlusSettingsSection {...(sectionProps(form, async () => [{ value: 'deepseek-official/deepseek-chat', label: 'DeepSeek · deepseek-chat' }]) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    fireEvent.click(screen.getByRole('switch', { name: 'settings.translate.title' }))
    fireEvent.click(screen.getByRole('tab', { name: 'settings.translate.mode.bilingual' }))
    fireEvent.change(screen.getByLabelText('settings.translate.target.title'), { target: { value: 'ja' } })
    fireEvent.change(screen.getByLabelText('settings.translate.provider.title'), { target: { value: 'deepl' } })
    fireEvent.change(screen.getByLabelText('settings.translate.key.title'), { target: { value: 'k-1' } })
    fireEvent.blur(screen.getByLabelText('settings.translate.key.title'))
    const ops = form.mutate.mock.calls.flatMap(call => call[0] as { op: string; path: string[] }[])
    expect(ops.length).toBeGreaterThanOrEqual(5)
    for (const op of ops) {
      expect(op.path.length, `${JSON.stringify(op.path)} must be multi-segment`).toBeGreaterThanOrEqual(2)
      expect(isVolatilePath(schema, op.path), `${JSON.stringify(op.path)} must resolve volatile against the Config schema`).toBe(true)
    }
    expect(ops).toContainEqual({ op: 'set', path: ['translate', 'enabled'], value: false  })
    expect(ops).toContainEqual({ op: 'set', path: ['translate', 'mode'], value: 'bilingual'  })
    expect(ops).toContainEqual({ op: 'set', path: ['translate', 'targetLanguage'], value: 'ja'  })
    expect(ops).toContainEqual({ op: 'set', path: ['translate', 'provider'], value: 'deepl'  })
    expect(ops).toContainEqual({ op: 'set', path: ['translate', 'deeplKey'], value: 'k-1'  })
  })

  it('reset is one atomic mutate clearing all twelve fields by multi-segment paths', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(sectionProps(form, async () => [{ value: 'deepseek-official/deepseek-chat', label: 'DeepSeek · deepseek-chat' }]) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    fireEvent.click(screen.getByRole('button', { name: 'settings.reset.action' }))
    expect(form.mutate).toHaveBeenCalledTimes(1)
    const ops = (form.mutate.mock.calls[0]![0] as { op: string; path: string[] }[]).map(op => op.path.join('.')).sort()
    expect(ops).toEqual([
      'translate.autoTranslateOnLoad', 'translate.deeplKey', 'translate.enabled', 'translate.llmModel', 'translate.mode', 'translate.provider', 'translate.targetLanguage',
      'viewport.mobileHeight', 'viewport.mobileWidth', 'viewport.padHeight', 'viewport.padWidth', 'web.bookmarkDisplay',
    ])
  })
})

describe('settings onForm seam (T34/S6: live settings view handoff)', () => {
  it('the served section hands its form to the caller-provided onForm', () => {
    const form = makeForm()
    const effects: Array<() => void> = []
    const lazyInjections: Array<[string[], (scope: unknown) => void]> = []
    const whileServedCalls: Array<{ register: () => () => void }> = []
    const slotInjects: Array<{ register: () => () => void }> = []
    const ctx = {
      effect: vi.fn((fn: () => void) => { effects.push(fn); return () => {} }),
      inject: vi.fn((names: string[], fn: (scope: unknown) => void) => { lazyInjections.push([names, fn]) }),
      configForms: {
        get: vi.fn(() => form),
        whileServed: vi.fn((_namespaces: readonly string[], register: () => () => void) => {
          whileServedCalls.push({ register })
          return () => {}
        }),
      },
      slots: {
        inject: vi.fn((_name: string, register: () => () => void) => { slotInjects.push({ register }); return () => {} }),
        register: vi.fn((options: Record<string, unknown>) => { slotRegistrations.push(options); return () => {} }),
      },
    }
    const slotRegistrations: Array<Record<string, unknown>> = []
    const forms: unknown[] = []
    registerBrowserPlusSettings(ctx as never, (key: string) => key, handed => { forms.push(handed) })
    lazyInjections.forEach(([names, fn]) => { if (names.includes('configForms')) fn(ctx) })
    effects.forEach(run => run())
    whileServedCalls[0].register()
    slotInjects[0].register()
    ;(slotRegistrations[0]!.inject as () => unknown)()
    expect(forms).toEqual([form])
  })
})

describe('provider options (T37+T38)', () => {
  it('offers auto and bing-free alongside the existing options', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(sectionProps(form, async () => [{ value: 'deepseek-official/deepseek-chat', label: 'DeepSeek · deepseek-chat' }]) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const provider = screen.getByLabelText('settings.translate.provider.title') as HTMLSelectElement
    const values = [...provider.querySelectorAll('option')].map(option => option.value)
    expect(values).toEqual(['auto', 'google-free', 'bing-free', 'deepl', 'dsh-llm'])
  })
})

describe('conditional provider config rows (T42: gated by provider selection)', () => {
  const renderWith = async (provider: string) => {
    const form = makeForm({ ...defaults, translate: { ...defaults.translate, provider } })
    const output = render(<BrowserPlusSettingsSection {...(sectionProps(form, async () => [{ value: 'p/m', label: 'P · M' }]) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)) })
    return output
  }

  it('deepl shows the key row and hides the model row', async () => {
    await renderWith('deepl')
    expect(screen.queryByLabelText('settings.translate.key.title')).not.toBeNull()
    expect(screen.queryByLabelText('settings.translate.model.title')).toBeNull()
  })

  it('dsh-llm shows the model row and hides the key row', async () => {
    await renderWith('dsh-llm')
    expect(screen.queryByLabelText('settings.translate.model.title')).not.toBeNull()
    expect(screen.queryByLabelText('settings.translate.key.title')).toBeNull()
  })

  it('auto, google-free, and bing-free show neither row', async () => {
    for (const provider of ['auto', 'google-free', 'bing-free']) {
      const output = await renderWith(provider)
      expect(screen.queryByLabelText('settings.translate.key.title')).toBeNull()
      expect(screen.queryByLabelText('settings.translate.model.title')).toBeNull()
      cleanup()
      void output
    }
  })
})

describe('model row (T38: dsh-llm model picker)', () => {
  const renderSection = (props: { loadModels: () => Promise<readonly { value: string; label: string }[]>; provider?: string; llmModel?: string }) => {
    const form = makeForm({ ...defaults, translate: { ...defaults.translate, provider: props.provider ?? 'dsh-llm', llmModel: props.llmModel ?? '' } })
    const output = render(<BrowserPlusSettingsSection {...(sectionProps(form, props.loadModels) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    return output
  }

  it('renders the model row with catalog options and selects the configured model', async () => {
    renderSection({ loadModels: async () => [{ value: 'deepseek-official/deepseek-chat', label: 'DeepSeek · deepseek-chat' }, { value: 'pi-ai/gpt-x', label: 'Pi · GPT-X' }], llmModel: 'pi-ai/gpt-x' })
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)) })
    const select = screen.getByLabelText('settings.translate.model.title') as HTMLSelectElement
    expect(select.disabled).toBe(false)
    expect(select.value).toBe('pi-ai/gpt-x')
    const values = [...select.querySelectorAll('option')].map(option => option.value)
    expect(values).toEqual(['', 'deepseek-official/deepseek-chat', 'pi-ai/gpt-x'])
  })

  it('disables the row and shows the hint when the catalog is empty', async () => {
    renderSection({ loadModels: async () => [] })
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)) })
    const select = screen.getByLabelText('settings.translate.model.title') as HTMLSelectElement
    expect(select.disabled).toBe(true)
    expect(screen.getByText('settings.translate.model.hint')).not.toBeNull()
  })

  it('shows the quota/time cost copy only when the provider is dsh-llm', async () => {
    renderSection({ loadModels: async () => [{ value: 'p/m', label: 'P · M' }], provider: 'dsh-llm' })
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)) })
    expect(screen.getByText('settings.translate.model.cost')).not.toBeNull()
    expect(screen.queryByText('settings.translate.model.hint')).toBeNull()
  })

  it('a model selection writes translate.llmModel through a multi-segment mutate op', async () => {
    const form = makeForm({ ...defaults, translate: { ...defaults.translate, provider: 'dsh-llm' } })
    render(<BrowserPlusSettingsSection {...(sectionProps(form, async () => [{ value: 'p/m', label: 'P · M' }]) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)) })
    fireEvent.change(screen.getByLabelText('settings.translate.model.title'), { target: { value: 'p/m' } })
    expect(form.mutate).toHaveBeenCalledWith([{ op: 'set', path: ['translate', 'llmModel'], value: 'p/m' }])
  })
})

describe('inline info tooltips (T43: hints never occupy a line)', () => {
  it('every selector/title row carries an info button whose tooltip holds the hint copy', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(sectionProps(form, async () => []) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const rows = [
      { title: 'settings.translate.title', hint: 'settings.translate.description' },
      { title: 'settings.translate.mode.title', hint: 'settings.translate.mode.hint' },
      { title: 'settings.translate.target.title', hint: 'settings.translate.target.hint' },
      { title: 'settings.translate.provider.title', hint: 'settings.translate.provider.hint' },
    ]
    for (const row of rows) {
      const info = screen.getByRole('button', { name: row.hint })
      const wrapper = info.closest('[data-tooltip-wrapper]') as HTMLElement | null
      expect(wrapper?.getAttribute('data-tooltip-label')).toBe(row.hint)
      expect(info.querySelector('.info-icon')).not.toBeNull()
    }
    // dedicated description lines are gone for these rows (About keeps its inline description)
    expect(screen.queryByText('settings.translate.description')).toBeNull()
  })

  it('the deepl key warning rides the info tooltip of the key row, not a description line', () => {
    const form = makeForm({ ...defaults, translate: { ...defaults.translate, provider: 'deepl' } })
    render(<BrowserPlusSettingsSection {...(sectionProps(form, async () => []) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const info = screen.getByRole('button', { name: 'settings.translate.key.warning' })
    expect((info.closest('[data-tooltip-wrapper]') as HTMLElement | null)?.getAttribute('data-tooltip-label')).toBe('settings.translate.key.warning')
    expect(screen.queryByText('settings.translate.key.warning')).toBeNull()
  })
})

describe('official select chrome + segmented mode control (T44)', () => {
  it('mode is an official SegmentedControl whose change writes the mode field', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(sectionProps(form, async () => []) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const group = screen.getByRole('tablist', { name: 'settings.translate.mode.title' })
    expect(group).not.toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: 'settings.translate.mode.fulltext' }))
    expect(form.mutate).toHaveBeenCalledWith([{ op: 'set', path: ['translate', 'mode'], value: 'fulltext' }])
  })

  it('selects carry the official chrome: appearance none, inset 12px chevron, l4 border, radius-md, 240px cap', async () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(sectionProps(form, async () => [{ value: 'p/m', label: 'P · M' }]) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const provider = screen.getByLabelText('settings.translate.provider.title') as HTMLSelectElement
    const cssText = getComputedStyle(provider).cssText
    expect(provider.className).toContain('bp-settingSelect')
    const styleEl = document.querySelector('style[data-plugin-css="dsh-browser-plus/Browser.module.css"]') as HTMLStyleElement | null
    const sheet = styleEl?.textContent ?? ''
    expect(sheet).toContain('appearance:none;-webkit-appearance:none;width:auto;max-width:240px;cursor:pointer}')
    expect(sheet).toContain("url('data:image/svg+xml,%3Csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"12\" height=\"12\" viewBox=\"0 0 12 12\" fill=\"none\"%3E%3Cpath d=\"M3 4.5L6 7.5L9 4.5\" stroke=\"%2381858C\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/%3E%3C/svg%3E')")
    expect(sheet).toContain('border:.5px solid var(--dsw-alias-border-l4)')
    expect(sheet).toContain('border-radius:var(--dsw-radius-md)')
    expect(sheet).toContain('max-width:240px')
    void cssText
  })
})

describe('dropdown width strategy (T45: short labels, full text on hover)', () => {
  it('provider options render short labels with the full copy in title', () => {
    const form = makeForm()
    render(<BrowserPlusSettingsSection {...(sectionProps(form, async () => []) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const provider = screen.getByLabelText('settings.translate.provider.title') as HTMLSelectElement
    const options = [...provider.querySelectorAll('option')]
    // Under the key-mock, every option pairs its short-key text with the
    // full-key title; the literal-key pairs below pin the strategy.
    const auto = options.find(option => option.value === 'auto')!
    expect(auto.textContent).toBe('settings.translate.provider.auto.short')
    expect(auto.title).toBe('settings.translate.provider.auto')
    const google = options.find(option => option.value === 'google-free')!
    expect(google.textContent).toBe('settings.translate.provider.google-free.short')
    expect(google.title).toBe('settings.translate.provider.google-free')
    const dsh = options.find(option => option.value === 'dsh-llm')!
    expect(dsh.textContent).toBe('settings.translate.provider.dsh-llm.short')
    expect(dsh.title).toBe('settings.translate.provider.dsh-llm')
  })

  it('model options carry the full label in title', async () => {
    const form = makeForm({ ...defaults, translate: { ...defaults.translate, provider: 'dsh-llm' } })
    render(<BrowserPlusSettingsSection {...(sectionProps(form, async () => [{ value: 'deepseek-official/deepseek-chat', label: 'DeepSeek · deepseek-chat (reasoning)' }]) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)) })
    const model = screen.getByLabelText('settings.translate.model.title') as HTMLSelectElement
    const option = [...model.querySelectorAll('option')].find(option => option.value === 'deepseek-official/deepseek-chat')!
    expect(option.title).toBe('DeepSeek · deepseek-chat (reasoning)')
  })
})

describe('inline save feedback (R7, websearch paradigm: hint after the changed row title)', () => {
  /** Deferred-mutate form so cases can observe the pending window. */
  const pendingForm = (): { form: FakeConfigForm; settle: (ok: boolean) => void } => {
    const form = makeForm()
    let settle: (ok: boolean) => void = () => {}
    const deferred = vi.fn(() => new Promise<boolean>(resolve => { settle = resolve }))
    ;(form as unknown as { mutate: typeof deferred }).mutate = deferred
    return { form, settle: ok => { settle(ok) } }
  }

  it('an accepted write shows the saved hint after that row title and auto-clears after 1.5s', async () => {
    vi.useFakeTimers()
    try {
      const { form, settle } = pendingForm()
      render(<BrowserPlusSettingsSection {...(sectionProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
      fireEvent.click(screen.getByRole('switch', { name: 'settings.translate.title' }))
      expect(screen.queryByRole('status')).toBeNull() // pending: no premature hint
      await act(async () => { settle(true) })
      const hint = screen.getByRole('status')
      expect(hint.textContent).toBe('settings.feedback.saved')
      expect(hint.className).toContain('bp-saveSaved')
      expect(hint.closest('h3')?.textContent).toContain('settings.translate.title')
      await act(async () => { vi.advanceTimersByTime(1500) })
      expect(screen.queryByRole('status')).toBeNull()
    } finally {
      vi.useRealTimers() // a mid-test failure must not leak fake timers to the file
    }
  })

  it('a Host refusal shows the failed hint with the failed tone on the same row', async () => {
    const { form, settle } = pendingForm()
    render(<BrowserPlusSettingsSection {...(sectionProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    fireEvent.change(screen.getByLabelText('settings.translate.target.title'), { target: { value: 'ja' } })
    await act(async () => { settle(false) })
    const hint = screen.getByRole('status')
    expect(hint.textContent).toBe('settings.feedback.failed')
    expect(hint.className).toContain('bp-saveFailed')
    expect(hint.closest('h3')?.textContent).toContain('settings.translate.target.title')
  })

  it('a transport failure (mutate rejects) shows the failed hint too', async () => {
    const form = makeForm()
    ;(form as unknown as { mutate: unknown }).mutate = vi.fn(() => Promise.reject(new Error('ERR_FAILED')))
    render(<BrowserPlusSettingsSection {...(sectionProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    fireEvent.click(screen.getByRole('switch', { name: 'settings.translate.title' }))
    await act(async () => { await Promise.resolve() })
    const hint = screen.getByRole('status')
    expect(hint.textContent).toBe('settings.feedback.failed')
  })

  it('a newer change moves the hint to its own row (single slot, latest wins) and rows stay enabled mid-flight', async () => {
    const { form, settle } = pendingForm()
    render(<BrowserPlusSettingsSection {...(sectionProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    fireEvent.click(screen.getByRole('switch', { name: 'settings.translate.title' }))
    // PENDING window: the write is in flight and no control disables (websearch paradigm)
    expect((screen.getByRole('switch', { name: 'settings.translate.title' }) as HTMLButtonElement).disabled).toBe(false)
    expect((screen.getByLabelText('settings.translate.target.title') as HTMLSelectElement).disabled).toBe(false)
    await act(async () => { settle(true) })
    expect(screen.getByRole('status').closest('h3')?.textContent).toContain('settings.translate.title')
    fireEvent.change(screen.getByLabelText('settings.translate.target.title'), { target: { value: 'ja' } })
    await act(async () => { settle(true) })
    expect(screen.getByRole('status').closest('h3')?.textContent).toContain('settings.translate.target.title')
  })

  it('the deepl key blur commit reports on the key row title', async () => {
    const { form, settle } = pendingForm()
    const deepl = makeForm({ ...defaults, translate: { ...defaults.translate, provider: 'deepl' } })
    ;(deepl as unknown as { mutate: unknown }).mutate = (form as unknown as { mutate: ReturnType<typeof vi.fn> }).mutate
    render(<BrowserPlusSettingsSection {...(sectionProps(deepl) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const key = screen.getByLabelText('settings.translate.key.title') as HTMLInputElement
    fireEvent.change(key, { target: { value: 'k-1' } })
    expect(screen.queryByRole('status')).toBeNull() // keystrokes report nothing
    fireEvent.blur(key)
    await act(async () => { settle(true) })
    const hint = screen.getByRole('status')
    expect(hint.textContent).toBe('settings.feedback.saved')
    expect(hint.closest('h3')?.textContent).toContain('settings.translate.key.title')
  })

  it('unmounting the key row with a pending draft still commits it (provider flip fires no blur)', async () => {
    // Publishing form: accepting translate.provider swaps the served snapshot so
    // the key row unmounts mid-edit, exactly like the live configForm.
    class PublishForm {
      private cached = snapshotOf({ ...defaults, translate: { ...defaults.translate, provider: 'deepl', deeplKey: 'k-0' } })
      private readonly listeners = new Set<() => void>()
      readonly set = vi.fn()
      readonly unset = vi.fn()
      readonly mutate = vi.fn((ops: readonly { op: string; path: string[]; value?: unknown }[]) => {
        const op = ops[0]
        if (op?.op === 'set' && op.path.join('.') === 'translate.provider') {
          this.cached = snapshotOf({ ...defaults, translate: { ...defaults.translate, provider: op.value as string, deeplKey: 'k-0' } })
          for (const listener of [...this.listeners]) listener()
        }
        return Promise.resolve(true)
      })
      getSnapshot(): unknown { return this.cached }
      subscribe(listener: () => void): () => void {
        this.listeners.add(listener)
        return () => { this.listeners.delete(listener) }
      }
    }
    const form = new PublishForm()
    render(<BrowserPlusSettingsSection {...(sectionProps(form as unknown as FormLike) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    fireEvent.change(screen.getByLabelText('settings.translate.key.title'), { target: { value: 'k-9' } })
    expect(form.mutate).not.toHaveBeenCalled() // typing alone commits nothing
    fireEvent.change(screen.getByLabelText('settings.translate.provider.title'), { target: { value: 'google-free' } })
    const keyOps = form.mutate.mock.calls
      .flatMap(call => call[0] as { op: string; path: string[]; value?: unknown }[])
      .filter(op => op.path.join('.') === 'translate.deeplKey')
    expect(keyOps).toEqual([{ op: 'set', path: ['translate', 'deeplKey'], value: 'k-9' }])
  })

  it('an unchanged blur commits nothing — no redundant write, no spurious hint', () => {
    const form = makeForm({ ...defaults, translate: { ...defaults.translate, provider: 'deepl' } })
    render(<BrowserPlusSettingsSection {...(sectionProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    const key = screen.getByLabelText('settings.translate.key.title') as HTMLInputElement
    fireEvent.change(key, { target: { value: '' } }) // served value is '' — unchanged
    fireEvent.blur(key)
    expect(form.mutate).not.toHaveBeenCalled()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('the reset row reports its atomic unset on its own title', async () => {
    const { form, settle } = pendingForm()
    render(<BrowserPlusSettingsSection {...(sectionProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    fireEvent.click(screen.getByRole('button', { name: 'settings.reset.action' }))
    await act(async () => { settle(true) })
    const hint = screen.getByRole('status')
    expect(hint.textContent).toBe('settings.feedback.saved')
    expect(hint.closest('h3')?.textContent).toContain('settings.reset.title')
  })
})

describe('grouped settings + conditional size editor (plan-012 T45/T46)', () => {
  const viewportDefaults = { mobileWidth: 390, mobileHeight: 844, padWidth: 820, padHeight: 1180 }
  const renderSection = (state: Record<string, unknown> = {}) => {
    const form = makeForm({ ...defaults, ...state } as never)
    const output = render(<BrowserPlusSettingsSection {...(sectionProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    return { form, output }
  }

  it('two fold cards render (翻译 / 用户偏好); the size-object select is the first row inside 用户偏好 (T58)', () => {
    renderSection({ viewport: viewportDefaults })
    const heads = [...document.querySelectorAll('button.bp-categoryHead')].map(head => head.getAttribute('aria-expanded'))
    expect(heads).toEqual(['true', 'true'])
    expect(screen.getByText('settings.group.translate')).not.toBeNull()
    expect(screen.getByText('settings.group.user')).not.toBeNull()
    expect(screen.getByText('settings.viewport.object')).not.toBeNull()
    expect(screen.getByText('settings.user.data.title')).not.toBeNull()
    const translateCard = screen.getByText('settings.group.translate').closest('section')!
    expect(translateCard.textContent).toContain('settings.translate.title')
    expect(translateCard.textContent).not.toContain('settings.web.language.title')
    const userCard = screen.getByText('settings.group.user').closest('section')!
    expect(userCard.textContent).not.toContain('settings.web.language.title') // T60: page-language row removed
    expect(userCard.textContent).toContain('settings.viewport.object')
    expect(userCard.textContent).not.toContain('settings.translate.title')
  })

  it('defaults to 默认 (collapsed, no size row); choosing an object expands only its row (plan-014 T48)', () => {
    renderSection({ viewport: viewportDefaults })
    const object = screen.getByLabelText('settings.group.viewport') as HTMLSelectElement
    expect([...object.querySelectorAll('option')].map(option => option.value)).toEqual(['default', 'mobile', 'pad'])
    expect(object.value).toBe('default')
    expect(screen.queryByLabelText('settings.viewport.mobile.title w')).toBeNull() // nothing expanded
    expect(screen.queryByLabelText('settings.viewport.pad.title w')).toBeNull()
    fireEvent.change(object, { target: { value: 'mobile' } })
    let width = screen.getByLabelText('settings.viewport.mobile.title w') as HTMLInputElement
    expect(width.value).toBe('390')
    expect(screen.queryByLabelText('settings.viewport.pad.title w')).toBeNull()
    fireEvent.change(object, { target: { value: 'pad' } })
    width = screen.getByLabelText('settings.viewport.pad.title w') as HTMLInputElement
    expect(width.value).toBe('820')
    expect(screen.queryByLabelText('settings.viewport.mobile.title w')).toBeNull()
  })

  it('size rows render even when the served form value carries no translate node (takeover 2026-12-20 B1a)', () => {
    // The size rows used to gate on `translate !== undefined` — a served value
    // missing the translate section silently hid the mobile/pad editors even
    // with an object selected. The rows own their fallbacks (viewportNode?.x
    // ?? default), so the translate node is irrelevant to them.
    const form = makeForm({ viewport: viewportDefaults })
    render(<BrowserPlusSettingsSection {...(sectionProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    fireEvent.change(screen.getByLabelText('settings.group.viewport') as HTMLSelectElement, { target: { value: 'mobile' } })
    expect((screen.getByLabelText('settings.viewport.mobile.title w') as HTMLInputElement).value).toBe('390')
    fireEvent.change(screen.getByLabelText('settings.group.viewport') as HTMLSelectElement, { target: { value: 'pad' } })
    expect((screen.getByLabelText('settings.viewport.pad.title w') as HTMLInputElement).value).toBe('820')
  })

  it('collapsing back to 默认 unmounts the row and still commits a pending draft', () => {
    const { form } = renderSection({ viewport: viewportDefaults })
    const object = screen.getByLabelText('settings.group.viewport') as HTMLSelectElement
    fireEvent.change(object, { target: { value: 'mobile' } })
    const width = screen.getByLabelText('settings.viewport.mobile.title w') as HTMLInputElement
    fireEvent.change(width, { target: { value: '420' } })
    fireEvent.change(object, { target: { value: 'default' } }) // collapse without a blur
    expect(form.mutate).toHaveBeenLastCalledWith([
      { op: 'set', path: ['viewport', 'mobileWidth'], value: 420 },
      { op: 'set', path: ['viewport', 'mobileHeight'], value: 844 },
    ])
    expect(screen.queryByLabelText('settings.viewport.mobile.title w')).toBeNull()
  })

  it('numbers use the coordinated text input (inputMode numeric, narrow class) and commit atomically on blur', () => {
    const { form } = renderSection({ viewport: viewportDefaults })
    fireEvent.change(screen.getByLabelText('settings.group.viewport') as HTMLSelectElement, { target: { value: 'mobile' } })
    const width = screen.getByLabelText('settings.viewport.mobile.title w') as HTMLInputElement
    expect(width.getAttribute('inputmode')).toBe('numeric')
    expect(width.getAttribute('type')).toBe('text') // official precedent: no native spinner
    expect(width.closest('span')?.className).toContain('bp-settingNumber') // the class lands on the Input wrap
    fireEvent.change(width, { target: { value: '400' } })
    expect(form.mutate).not.toHaveBeenCalled()
    fireEvent.blur(width)
    expect(form.mutate).toHaveBeenLastCalledWith([
      { op: 'set', path: ['viewport', 'mobileWidth'], value: 400 },
      { op: 'set', path: ['viewport', 'mobileHeight'], value: 844 },
    ])
  })

  it('switching the object away from a row with a pending draft still commits the pair (unmount flush)', () => {
    const { form } = renderSection({ viewport: viewportDefaults })
    fireEvent.change(screen.getByLabelText('settings.group.viewport') as HTMLSelectElement, { target: { value: 'mobile' } })
    const width = screen.getByLabelText('settings.viewport.mobile.title w') as HTMLInputElement
    fireEvent.change(width, { target: { value: '410' } })
    expect((screen.getByLabelText('settings.viewport.mobile.title w') as HTMLInputElement).value).toBe('410') // staged locally
    const object = screen.getByLabelText('settings.group.viewport') as HTMLSelectElement
    fireEvent.change(object, { target: { value: 'pad' } }) // unmounts the mobile row without a blur
    expect(form.mutate).toHaveBeenLastCalledWith([
      { op: 'set', path: ['viewport', 'mobileWidth'], value: 410 },
      { op: 'set', path: ['viewport', 'mobileHeight'], value: 844 },
    ])
  })

  it('a committed size row shows the inline saved hint on its own title', async () => {
    renderSection({ viewport: viewportDefaults })
    fireEvent.change(screen.getByLabelText('settings.group.viewport') as HTMLSelectElement, { target: { value: 'mobile' } })
    const width = screen.getByLabelText('settings.viewport.mobile.title w') as HTMLInputElement
    fireEvent.change(width, { target: { value: '400' } })
    fireEvent.blur(width)
    await act(async () => { await Promise.resolve() })
    const hint = screen.getByRole('status')
    expect(hint.textContent).toBe('settings.feedback.saved')
    expect(hint.closest('h3')?.textContent).toContain('settings.viewport.mobile.title')
  })

  it('reset clears all twelve fields (7 translate + 4 viewport + web display)', () => {
    const { form } = renderSection({ viewport: viewportDefaults })
    fireEvent.click(screen.getByRole('button', { name: 'settings.reset.action' }))
    const fields = (form.mutate.mock.calls[0]![0] as { op: string; path: string[] }[]).map(op => op.path.join('.')).sort()
    expect(fields).toEqual([
      'translate.autoTranslateOnLoad', 'translate.deeplKey', 'translate.enabled', 'translate.llmModel', 'translate.mode', 'translate.provider', 'translate.targetLanguage',
      'viewport.mobileHeight', 'viewport.mobileWidth', 'viewport.padHeight', 'viewport.padWidth', 'web.bookmarkDisplay',
    ])
  })
})

describe('user-preference save hints (R9-4)', () => {
  it('the bookmark-display row shows the inline saved hint on commit', async () => {
    const form = makeForm({ ...defaults } as never)
    render(<BrowserPlusSettingsSection {...(sectionProps(form) as unknown as ComponentProps<typeof BrowserPlusSettingsSection>)} />)
    expandBoth()
    fireEvent.change(screen.getByLabelText('settings.user.bookmarkDisplay'), { target: { value: 'bar' } })
    await act(async () => { await Promise.resolve() })
    const hint = screen.getByRole('status')
    expect(hint.textContent).toBe('settings.feedback.saved')
    expect(hint.closest('h3')?.textContent).toContain('settings.user.bookmarkDisplay')
    expect(screen.queryByLabelText('settings.web.language.title')).toBeNull() // T60: row removed
  })
})
