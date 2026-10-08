// Styles module (plan R1 / ADR-011): deterministic bp- class map, full-rule
// cssText ported from the official compiled stylesheet, and a claimStyles-
// aligned one-shot injection.
import { describe, expect, it } from 'vitest'
import { browserPlusClasses, browserPlusCssText, injectBrowserPlusStyles } from '../../src/client/view/styles.ts'

const STYLE_TAG = 'dsh-browser-plus/Browser.module.css'

describe('class map and cssText consistency', () => {
  it('every class name starts with bp- (immune to any official build hash)', () => {
    for (const name of Object.values(browserPlusClasses)) {
      expect(name.startsWith('bp-')).toBe(true)
    }
  })

  it('cssText covers exactly the class map (plus shared rules)', () => {
    for (const name of Object.values(browserPlusClasses)) {
      expect(browserPlusCssText).toContain(`.${name}{`)
    }
  })

  it('carries the dsw token families (alias/radius/font)', () => {
    expect(browserPlusCssText).toMatch(/--dsw-alias-/)
    expect(browserPlusCssText).toMatch(/--dsw-radius-/)
    expect(browserPlusCssText).toMatch(/--dsw-font-/)
  })

  it('carries the bare pointer rule (:global in compiled-expanded form)', () => {
    expect(browserPlusCssText).toContain('html:has([data-dockkit-pointer]) .bp-webview{')
  })

  it('drops the iframe-only sandbox faces (sandboxOff/sandboxWarning/limit)', () => {
    expect(browserPlusCssText).not.toContain('sandbox')
    expect(browserPlusCssText).not.toContain('bp-limit')
  })

  it('ports the official rule-block scale (31 blocks minus 3 dropped >= 28)', () => {
    const blocks = browserPlusCssText.match(/\{/g)?.length ?? 0
    expect(blocks).toBeGreaterThanOrEqual(28)
  })
})

describe('injectBrowserPlusStyles (claimStyles-aligned)', () => {
  it('appends one style element with both data attributes, idempotently', () => {
    injectBrowserPlusStyles()
    injectBrowserPlusStyles()
    const styles = document.head.querySelectorAll(`style[data-plugin-css="${STYLE_TAG}"]`)
    expect(styles).toHaveLength(1)
    const tag = styles[0]
    expect((tag as HTMLElement).dataset.plugin).toBe('dsh-browser-plus')
    expect(tag.textContent).toBe(browserPlusCssText)
  })
})
