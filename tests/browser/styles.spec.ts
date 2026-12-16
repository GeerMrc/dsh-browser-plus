// Styles module (plan R1 / ADR-011): deterministic bp- class map, full-rule
// cssText ported from the official compiled stylesheet, and a claimStyles-
// aligned one-shot injection.
import { describe, expect, it } from 'vitest'
import { browserPlusClasses, browserPlusCssText, browserPlusMetrics, injectBrowserPlusStyles } from '../../src/client/view/styles.ts'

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

describe('T25 style-parity token whitelist', () => {
  // The parity inventory (docs/evidence/T25-style-parity.md): every alias the
  // official browser/settings surfaces use; radius/font stay family-checked.
  const INVENTORY = new Set([
    // browser surface (official Browser.module.css)
    '--dsw-alias-bg-base', '--dsw-alias-bg-layer-1', '--dsw-alias-bg-layer-2',
    '--dsw-alias-border-l2', '--dsw-alias-border-l3',
    '--dsw-alias-interactive-bg-hover',
    '--dsw-alias-label-primary', '--dsw-alias-label-secondary', '--dsw-alias-label-tertiary', '--dsw-alias-label-quaternary',
    '--dsw-alias-scrollbar-bg-l2', '--dsw-alias-scrollbar-hover-l2',
    '--dsw-alias-state-business-primary', '--dsw-alias-state-error-primary', '--dsw-alias-state-warn-primary', '--dsw-alias-state-success-primary', '--dsw-alias-border-l4',
    // settings surface (official ui-settings css)
    '--dsw-alias-bg-mask-1', '--dsw-alias-bg-module-platform',
    '--dsw-alias-brand-primary-new-colorprimary-new-color',
    '--dsw-alias-settings-card-fill', '--dsw-alias-settings-card-stroke',
  ])

  it('T40 hotfix: the running translate icon is color-only — no spinner animation, icon never hidden', () => {
    // Compound selector: the running button is disabled, and .bp-tool:disabled
    // (0,2,0) would out-rank a bare .bp-toolBusy (0,1,0) — color must win.
    expect(browserPlusCssText).toContain('.bp-tool.bp-toolBusy{color:var(--dsw-alias-state-warn-primary)}')
    expect(browserPlusCssText).not.toContain('bp-busy-spin')
    expect(browserPlusCssText).not.toContain('.bp-toolBusy svg{display:none}')
  })

  it('R7: inline save feedback follows the websearch paradigm — 12px hint, success green saved / error red failed', () => {
    expect(browserPlusCssText).toContain('.bp-saveSaved{font-size:12px;margin-left:6px;color:var(--dsw-alias-state-success-primary)}')
    expect(browserPlusCssText).toContain('.bp-saveFailed{font-size:12px;margin-left:6px;color:var(--dsw-alias-state-error-primary)}')
  })

  it('every --dsw token reference is alias-inventoried or radius/font scale', () => {
    const tokens = [...new Set([...browserPlusCssText.matchAll(/var\((--dsw-[a-z0-9-]+)/g)].map((match) => match[1]))]
    expect(tokens.length).toBeGreaterThan(0)
    for (const token of tokens) {
      const family = token.startsWith('--dsw-radius-') || token.startsWith('--dsw-font-')
      expect(family || INVENTORY.has(token), token).toBe(true)
    }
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

  it('R9/plan-013: the group title row centers its control, and number inputs are 56px with centered text', () => {
    expect(browserPlusCssText).toContain('display:flex;align-items:center}.bp-settingGroupTitle .bp-settingSelect{margin-left:auto}')
    expect(browserPlusCssText).toContain('.bp-settingGroupTitle .bp-settingSelect{margin-left:auto}')
    expect(browserPlusCssText).toContain('.bp-settingNumber{width:56px}')
    expect(browserPlusCssText).toContain('.bp-settingNumber input{text-align:center}')
  })
  it('the flyout panel is content-fit with pinned bounds so measured placement matches the estimate ceiling (R20/R21)', () => {
    expect(browserPlusCssText).toContain('.bp-barDrop{')
    const rule = browserPlusCssText.slice(browserPlusCssText.indexOf('.bp-barDrop{'))
    const body = rule.slice(0, rule.indexOf('}') + 1)
    expect(body).toContain('box-sizing:border-box')
    expect(body).toContain('width:max-content')
    expect(body).toContain('min-width:120px')
    expect(body).toContain('max-width:260px')
  })
})

describe('R22-4 metric constants layer (single source for style + placement math)', () => {
  it('exports the pinned scale (T25 evidence table values)', () => {
    expect(browserPlusMetrics).toEqual({
      toolbarHeight: 38,
      toolSize: 28,
      managerBodyWidth: 460,
      managerNoteInputWidth: 96,
      managerLabelWidth: 170,
      managerRowHeight: 34,
      managerToolSize: 24,
      managerUrlMinWidth: 80,
      managerSelectMaxWidth: 132,
      managerGroupGap: 8,
      managerPanelMaxHeightPct: 78,
      managerPanelMaxHeightPx: 560,
      barDropMinWidth: 120,
      barDropMaxWidth: 260,
      barDropRowHeight: 34,
      barDropPanelPad: 8,
      bookmarkBarItemMinWidth: 32,
      bookmarkBarItemMaxWidth: 180,
      managerIndentBase: 16,
      managerIndentStep: 20,
    })
  })

  it('cssText derives from the constants (no free-floating copies of the shared numbers)', () => {
    expect(browserPlusCssText).toContain(`width:min(${browserPlusMetrics.managerBodyWidth}px,100%)`)
    expect(browserPlusCssText).toContain(`min-width:${browserPlusMetrics.barDropMinWidth}px`)
    expect(browserPlusCssText).toContain(`max-width:${browserPlusMetrics.barDropMaxWidth}px`)
    expect(browserPlusCssText).toContain(`width:${browserPlusMetrics.managerNoteInputWidth}px`)
    expect(browserPlusCssText).toContain(`width:${browserPlusMetrics.managerLabelWidth}px`)
    expect(browserPlusCssText).toContain(`min-height:${browserPlusMetrics.managerRowHeight}px`)
    expect(browserPlusCssText).toContain(`max-width:${browserPlusMetrics.bookmarkBarItemMaxWidth}px;min-width:${browserPlusMetrics.bookmarkBarItemMinWidth}px`)
  })

  it('R23: manager proportion polish — wider body, group blocks, no per-row rule lines (structure unchanged)', () => {
    // The panel reads elongated at 400px with 16 rows; 460 + 78% cap shortens
    // the aspect, folder rows become visual blocks via an 8px gap instead of
    // per-row hairlines (border noise halved), and the moveTo select sheds its
    // settings-page width (240) for its short group names.
    expect(browserPlusCssText).toContain('.bp-managerPanel{display:flex;flex-direction:column;')
    expect(browserPlusCssText).toContain(`.bp-managerRow.bp-managerFolder{margin-top:${browserPlusMetrics.managerGroupGap}px}`)
    expect(browserPlusCssText).toContain(`.bp-managerRow .bp-settingSelect{max-width:${browserPlusMetrics.managerSelectMaxWidth}px}`)
    expect(browserPlusCssText).not.toContain('.bp-managerRow + .bp-managerRow{border-top')
  })

  it('R24: the panel height is bounded by an absolute pixel ceiling, not only the viewport share', () => {
    // A viewport-percentage cap alone lets the panel grow lanky on tall
    // windows before scrolling engages. The px ceiling (~head + 12 rows +
    // foot) bounds the dialog to a fixed aspect regardless of window size:
    // beyond ~12 visible rows the body scrolls.
    expect(browserPlusCssText).toContain(`max-height:min(${browserPlusMetrics.managerPanelMaxHeightPct}%, ${browserPlusMetrics.managerPanelMaxHeightPx}px)`)
    expect(browserPlusMetrics.managerPanelMaxHeightPx).toBe(560)
  })
})
