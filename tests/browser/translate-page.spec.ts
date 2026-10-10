// T31 page script: the IIFE installs window.__browserPlusTr inside the guest
// (executeJavaScript); these specs drive it through indirect eval against a
// real happy-dom document — the same surface the engine will call.
import { describe, expect, it } from 'vitest'
import { BROWSER_PLUS_PAGE_SCRIPT, BROWSER_PLUS_TR_GLOBAL } from '../../src/client/translate/page-script.ts'

interface PageApi {
  extract(limit: number): { nodes: readonly { readonly id: number; readonly text: string }[]; done: boolean }
  apply(mode: 'fulltext' | 'bilingual', entries: readonly { readonly id: number; readonly text: string }[]): { applied: number }
}

const install = (): PageApi => {
  // A fresh document per install: the script targets document.body.
  document.body.innerHTML = ''
  ;(0, eval)(BROWSER_PLUS_PAGE_SCRIPT)
  return (window as unknown as Record<string, PageApi>)[BROWSER_PLUS_TR_GLOBAL]
}

const sampleDom = (): void => {
  document.body.innerHTML = [
    '<p>first paragraph</p>',
    '<script>var x = "ignore me";</script>',
    '<style>.a { color: red }</style>',
    '<code>const y = 1</code>',
    '<noscript>no scripts</noscript>',
    '<textarea>editor text</textarea>',
    '<template>template text</template>',
    '<div>   </div>',
    '<div><span>second</span> tail text</div>',
  ].join('')
}

describe('extract (T31: traversal, skip rules, pagination)', () => {
  it('collects visible text and skips script/style/code/noscript/textarea/template and whitespace', () => {
    install()
    sampleDom()
    const api = (window as unknown as Record<string, PageApi>)[BROWSER_PLUS_TR_GLOBAL]
    const all: { id: number; text: string }[] = []
    for (;;) {
      const page = api.extract(10)
      all.push(...page.nodes)
      if (page.done) break
    }
    expect(all.map(node => node.text)).toEqual(['first paragraph', 'second', ' tail text'])
  })

  it('paginates with a stable cursor and unique ids', () => {
    install()
    sampleDom()
    const api = (window as unknown as Record<string, PageApi>)[BROWSER_PLUS_TR_GLOBAL]
    const first = api.extract(1)
    expect(first.nodes).toHaveLength(1)
    expect(first.done).toBe(false)
    const second = api.extract(1)
    expect(second.nodes[0]!.id).not.toBe(first.nodes[0]!.id)
    const rest = api.extract(10)
    expect(rest.done).toBe(true)
    expect(rest.nodes).toHaveLength(1)
    const exhausted = api.extract(10)
    expect(exhausted.nodes).toHaveLength(0)
    expect(exhausted.done).toBe(true)
  })

  it('reinstalls reset the registry (fresh ids, fresh cursor)', () => {
    install()
    sampleDom()
    const before = (window as unknown as Record<string, PageApi>)[BROWSER_PLUS_TR_GLOBAL]
    expect(before.extract(10).nodes.length).toBeGreaterThan(0)
    const api = install()
    sampleDom()
    const page = api.extract(1)
    expect(page.nodes[0]!.id).toBe(1)
  })
})

describe('apply (T31: replacement, skip rules)', () => {
  it('replaces text content for fulltext mode', () => {
    install()
    sampleDom()
    const api = (window as unknown as Record<string, PageApi>)[BROWSER_PLUS_TR_GLOBAL]
    const page = api.extract(10)
    const applied = api.apply('fulltext', page.nodes.map(node => ({ id: node.id, text: `zh:${node.text}` })))
    expect(applied.applied).toBe(page.nodes.length)
    expect(document.body.querySelector('p')!.textContent).toBe('zh:first paragraph')
  })

  it('apply skips unknown ids without throwing', () => {
    install()
    sampleDom()
    const api = (window as unknown as Record<string, PageApi>)[BROWSER_PLUS_TR_GLOBAL]
    expect(api.apply('fulltext', [{ id: 999, text: 'x' }])).toEqual({ applied: 0 })
  })

  it('repeated apply overwrites the translation', () => {
    install()
    sampleDom()
    const api = (window as unknown as Record<string, PageApi>)[BROWSER_PLUS_TR_GLOBAL]
    const page = api.extract(10)
    api.apply('fulltext', page.nodes.map(node => ({ id: node.id, text: 'A' })))
    api.apply('fulltext', page.nodes.map(node => ({ id: node.id, text: 'B' })))
    expect(document.body.querySelector('p')!.textContent).toBe('B')
  })
})

describe('bilingual apply (T32, X2-D1 independent acceptance)', () => {
  const setup = (): { api: PageApi; ids: readonly number[] } => {
    install()
    sampleDom()
    const api = (window as unknown as Record<string, PageApi>)[BROWSER_PLUS_TR_GLOBAL]
    const page = api.extract(10)
    return { api, ids: page.nodes.map(node => node.id) }
  }
  const spanOf = (id: number): Element | null => document.body.querySelector(`[data-bp-tr-seg="${String(id)}"]`)

  it('inserts span[data-bp-tr] after each node leaving originals untouched', () => {
    const { api, ids } = setup()
    api.apply('bilingual', ids.map(id => ({ id, text: `zh:${String(id)}` })))
    const paragraph = document.body.querySelector('p')!
    expect(paragraph.childNodes[0]!.nodeValue).toBe('first paragraph')
    const span = spanOf(ids[0]!)
    expect(span).not.toBeNull()
    expect(span!.getAttribute('data-bp-tr')).toBe('')
    expect(span!.textContent).toBe(`zh:${String(ids[0])}`)
    expect(span!.previousSibling).toBe(paragraph.childNodes[0])
  })
})
