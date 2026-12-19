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
    // manager danger tools (R26-1: official PluginManagerPage deleteButton wash)
    '--dsw-alias-interactive-bg-hover-danger',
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
      managerRowHeight: 34,
      managerToolSize: 24,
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
      managerIndentBase: 12,
      managerIndentStep: 32,
    })
  })

  it('cssText derives from the constants (no free-floating copies of the shared numbers)', () => {
    expect(browserPlusCssText).toContain(`width:min(${browserPlusMetrics.managerBodyWidth}px,100%)`)
    expect(browserPlusCssText).toContain(`min-width:${browserPlusMetrics.barDropMinWidth}px`)
    expect(browserPlusCssText).toContain(`max-width:${browserPlusMetrics.barDropMaxWidth}px`)
    expect(browserPlusCssText).toContain(`width:${browserPlusMetrics.managerNoteInputWidth}px`)
    expect(browserPlusCssText).toContain(`min-height:${browserPlusMetrics.managerRowHeight}px`)
    expect(browserPlusCssText).toContain(`max-width:${browserPlusMetrics.bookmarkBarItemMaxWidth}px;min-width:${browserPlusMetrics.bookmarkBarItemMinWidth}px`)
  })

  it('F-4\': the bar scrolls horizontally — full-length titles never overflow the pane (E-14 guard)', () => {
    // Dropping the JS slice lets items run to their 180px CSS clamp; the bar
    // container needs an explicit horizontal scroll as the width fallback
    // (same intrinsic-sizing lesson as the manager panel's E-14).
    expect(browserPlusCssText).toContain('.bp-bookmarkBar{flex:none;display:flex;align-items:center;gap:2px;overflow-x:auto;')
  })

  it('R23: manager proportion polish — wider body, group blocks, no per-row rule lines (structure unchanged)', () => {
    // The panel reads elongated at 400px with 16 rows; 460 + 78% cap shortens
    // the aspect, folder rows become visual blocks via an 8px gap instead of
    // per-row hairlines (border noise halved), and the moveTo select sheds its
    // settings-page width (240) for its short group names.
    expect(browserPlusCssText).toContain('.bp-managerPanel{display:flex;flex-direction:column;')
    expect(browserPlusCssText).toContain(`.bp-managerRow.bp-managerFolder{margin-top:${browserPlusMetrics.managerGroupGap}px}`)
    expect(browserPlusCssText).toContain(`.bp-managerRow .bp-settingSelect{width:${browserPlusMetrics.managerSelectMaxWidth}px;flex:none}`)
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

describe('R26: manager official-parity polish (icon source + danger tools)', () => {
  it('R26-1: the head close tool shares the standard hover fill — no special-case disable', () => {
    // Beta.20 disabled the head x hover background while row tools kept
    // theirs; the official Modal close (Modal.module.css:102-121) hovers like
    // every icon button, so the special-case rule is gone.
    expect(browserPlusCssText).not.toContain('.bp-managerHead .bp-managerTool:hover')
  })

  it('R26-1: row delete tools carry the official danger treatment (PluginManagerPage deleteButton pattern)', () => {
    // color: error-primary at rest; hover/:active wash in
    // interactive-bg-hover-danger with the official non-danger fallback.
    expect(browserPlusCssText).toContain('.bp-managerTool.bp-managerToolDanger{color:var(--dsw-alias-state-error-primary)}')
    expect(browserPlusCssText).toContain('.bp-managerTool.bp-managerToolDanger:active{background:var(--dsw-alias-interactive-bg-hover-danger,var(--dsw-alias-interactive-bg-hover))}')
    expect(browserPlusCssText).toContain('@media (hover: hover){.bp-managerTool.bp-managerToolDanger:hover{color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-interactive-bg-hover-danger,var(--dsw-alias-interactive-bg-hover))}}')
  })

  it('R26-2: the moveTo select is a fixed grid column, not a content-fit floater', () => {
    // width:auto sized the select per group name (68-132px), so its left edge
    // and the flex:1 title's right edge wandered row by row. A fixed width
    // restores one shared column line (R23's cap-only rule superseded).
    expect(browserPlusCssText).toContain(`.bp-managerRow .bp-settingSelect{width:${browserPlusMetrics.managerSelectMaxWidth}px;flex:none}`)
  })

  it('R26-2: folder rows get a wide name column and a tertiary folder glyph (FileTree differentiation)', () => {
    // The folder name rides flex:1 so the trailing tool cluster (+, trash)
    // right-aligns with bookmark rows' trash; the leading 16px glyph in
    // label-tertiary is the official folder/file differentiation signal
    // (FileTree.module.css:72-81 — icon type + color, no weight change).
    expect(browserPlusCssText).toContain('.bp-managerFolderIcon{flex:none;display:inline-flex;color:var(--dsw-alias-label-tertiary)}')
    expect(browserPlusCssText).toContain('.bp-managerInput.bp-managerFolderName{flex:1 1 auto;min-width:0;width:auto}')
  })

  it('R26-2: indent step exceeds the folder leading, so children sit strictly right of the parent name', () => {
    // Leading = glyph 16 + gap 8 = 24px; step 32 keeps every child's first
    // element 8px right of the parent's name start (depth 0/1/2 name starts
    // 36/68/100 vs child starts 44/76/108). Base 12 aligns depth-0 rows with
    // the head/foot 12px padding; row right padding matches (12px).
    expect(browserPlusMetrics.managerIndentBase).toBe(12)
    expect(browserPlusMetrics.managerIndentStep).toBe(32)
    expect(browserPlusMetrics.managerIndentStep).toBeGreaterThanOrEqual(24 + 8)
    expect(browserPlusCssText).toContain(`.bp-managerRow{display:flex;align-items:center;gap:8px;min-height:${browserPlusMetrics.managerRowHeight}px;padding:3px 12px}`)
  })

  it('R26-3: manager inputs ride the official InlineEditor treatment (28px/R8/13px/bg-base)', () => {
    // The Input primitive has no sm variant; scoped overrides replicate the
    // official inline-edit primitive (InlineEditor.module.css:1-19 — the
    // component itself cannot host StagedText: no placeholder/maxLength
    // passthrough, autoFocus, textarea). Focus ink stays the primitive's
    // state-business-primary. 34px row = 28px input + 2x3px breathing, the
    // official menu-row rhythm.
    expect(browserPlusCssText).toContain('.bp-managerRow .bp-managerInput{box-sizing:border-box;height:28px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base)}')
    expect(browserPlusCssText).toContain('.bp-managerInput input{font:var(--dsw-font-xs-13)}')
  })

  it('R26-3: row hover is the interactive wash (not bg-layer-1, which melted into the input chrome)', () => {
    expect(browserPlusCssText).toContain('@media (hover: hover){.bp-managerRow:hover{background:var(--dsw-alias-interactive-bg-hover)}}')
    expect(browserPlusCssText).not.toContain('.bp-managerRow:hover{background:var(--dsw-alias-bg-layer-1)}')
  })

  it('R26-3: the empty state carries the row font (was inheriting the host body default)', () => {
    expect(browserPlusCssText).toContain('.bp-managerEmpty{font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-tertiary)}')
  })

  it('R26-4: placeholder ink is pinned to the official form token in plugin scope', () => {
    // Same value the Input primitive applies (Input.module.css:36-38); the
    // plugin-scoped rule keeps manager placeholders on label-tertiary even if
    // the primitive's own styling drifts.
    expect(browserPlusCssText).toContain('.bp-managerInput input::placeholder{color:var(--dsw-alias-label-tertiary)}')
  })

  it('R26-5: the head count is the official session badge (SessionPanel badgeTotal, verbatim)', () => {
    // Full C4 transcription: 16px pill, tabular 11/500, interactive wash fill,
    // label-secondary ink — the bare gray "16" fragment becomes a badge.
    expect(browserPlusCssText).toContain('.bp-managerCount{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:16px;height:16px;padding:0 5px;border-radius:999px;corner-shape:round;font-size:11px;font-weight:500;font-variant-numeric:tabular-nums;line-height:16px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);flex:none}')
  })

  it('R26-6: the clear action wears the official consumer danger override (PluginManagerPage .danger, verbatim)', () => {
    // No danger Button variant exists; the official pattern rebinds the two
    // CSS variables — red ink in a 30% red frame, hover flips to an 8% red wash.
    expect(browserPlusCssText).toContain('.bp-managerDanger{color:var(--dsw-alias-state-error-primary);--dsh-button-outline-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 30%, transparent);--dsw-alias-interactive-bg-hover:color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent)}')
  })

  it('R26-7: the R13-era dead classes are gone (no tsx consumer since the R13-2 note-first rework)', () => {
    expect(browserPlusCssText).not.toContain('.bp-managerLabel{')
    expect(browserPlusCssText).not.toContain('.bp-managerUrl{')
    expect(browserPlusCssText).not.toContain('.bp-managerFolder{flex:none}')
  })

  it('R26-8: the panel carries an explicit width, so row max-content can never stretch the dialog (E-14)', () => {
    // Removing the JS title slice let full titles feed the panel's
    // shrink-to-fit sizing: one long URL title stretched the dialog to its
    // 94% cap while the body stayed pinned at 460px — a ~65% blank right
    // half. An explicit width severs the intrinsic chain; the 94% share
    // keeps narrow-pane behavior identical to the old max-width.
    const rule = browserPlusCssText.slice(browserPlusCssText.indexOf('.bp-managerPanel{'))
    expect(rule.slice(0, rule.indexOf('}') + 1)).toContain(`width:min(${browserPlusMetrics.managerBodyWidth}px,94%)`)
  })

  it('R26-8 (gate6 F-2): the 28px inline-edit override declares border-box like its official source', () => {
    // InlineEditor.module.css ships box-sizing:border-box; without it the
    // 0.5px hairlines render the 28px box as 29px and the 34=28+2x3 row
    // arithmetic drifts by 1px.
    expect(browserPlusCssText).toContain('.bp-managerRow .bp-managerInput{box-sizing:border-box;height:28px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base)}')
  })

  it('R26-8 (gate6 F-3): the base manager tool hover joins the hover-capable media block (web-styling L27)', () => {
    expect(browserPlusCssText).toContain('@media (hover: hover){.bp-managerTool:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}}')
    expect(browserPlusCssText).not.toContain('}.bp-managerTool:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}')
  })
})
