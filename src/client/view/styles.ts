/** Browser chrome styles (ADR-011): deterministic bp- class map and the
 * full-rule cssText ported from the official compiled stylesheet (31 -> 28 rule
 * blocks; iframe-only sandbox faces dropped). Injected once via a style element
 * whose data attributes match the host claimStyles() contract. */

/** Deterministic class names for the browser chrome. */
export const browserPlusClasses = {
  address: 'bp-address',
  addressBox: 'bp-addressBox',
  addressChanged: 'bp-addressChanged',
  addressGo: 'bp-addressGo',
  addressUnknown: 'bp-addressUnknown',
  content: 'bp-content',
  failure: 'bp-failure',
  frame: 'bp-frame',
  placeholder: 'bp-placeholder',
  restore: 'bp-restore',
  restoreLabel: 'bp-restoreLabel',
  restoreTitle: 'bp-restoreTitle',
  restoreUrl: 'bp-restoreUrl',
  root: 'bp-root',
  setting: 'bp-setting',
  settingTitle: 'bp-settingTitle',
  settingDesc: 'bp-settingDesc',
  settingControl: 'bp-settingControl',
  settingSelect: 'bp-settingSelect',
  saveSaved: 'bp-saveSaved',
  saveFailed: 'bp-saveFailed',
  infoButton: 'bp-infoButton',
  infoIcon: 'bp-infoIcon',
  start: 'bp-start',
  titleIcon: 'bp-titleIcon',
  tool: 'bp-tool',
  toolbar: 'bp-toolbar',
  toolBadge: 'bp-toolBadge',
  toolBusy: 'bp-toolBusy',
  toolWrap: 'bp-toolWrap',
  viewport: 'bp-viewport',
  viewportDevice: 'bp-viewportDevice',
  addressStar: 'bp-addressStar',
  titleBadge: 'bp-titleBadge',
  managerRow: 'bp-managerRow',
  managerInput: 'bp-managerInput',
  managerFolderName: 'bp-managerFolderName',
  managerFolderIcon: 'bp-managerFolderIcon',
  managerFolder: 'bp-managerFolder',
  managerEmpty: 'bp-managerEmpty',
  managerBody: 'bp-managerBody',
  managerOverlay: 'bp-managerOverlay',
  managerPanel: 'bp-managerPanel',
  managerHead: 'bp-managerHead',
  managerHeading: 'bp-managerHeading',
  managerFoot: 'bp-managerFoot',
  managerDanger: 'bp-managerDanger',
  managerTool: 'bp-managerTool',
  managerToolDanger: 'bp-managerToolDanger',
  managerCount: 'bp-managerCount',
  bookmarkBar: 'bp-bookmarkBar',
  categoryCard: 'bp-categoryCard',
  categoryHead: 'bp-categoryHead',
  categoryTitle: 'bp-categoryTitle',
  categoryChevron: 'bp-categoryChevron',
  bookmarkBarItem: 'bp-bookmarkBarItem',
  barDrop: 'bp-barDrop',
  barDropItem: 'bp-barDropItem',
  managerTitle: 'bp-managerTitle',
  settingGroupTitle: 'bp-settingGroupTitle',
  settingNumber: 'bp-settingNumber',
  webview: 'bp-webview',
} as const

/** Shared pixel scale for the plugin's own chrome surfaces (R22-4): the one
 * source both the cssText below and the flyout placement math (menu.ts)
 * consume, so the laid-out metrics and the geometry estimates cannot drift
 * apart. Values are the T25 style-parity scale (docs/evidence/T25-style-parity.md). */
export const browserPlusMetrics = {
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
} as const

/** Full stylesheet text; the :global pointer rule appears in compiled-expanded
 * form. Shared numbers interpolate from {@link browserPlusMetrics}. */
const M = browserPlusMetrics
export const browserPlusCssText = `.bp-root{height:100%;min-height:0;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);flex-direction:column;flex:auto;display:flex}.bp-toolbar{box-sizing:border-box;border-bottom:.5px solid var(--dsw-alias-border-l3);flex:none;align-items:center;gap:4px;height:${M.toolbarHeight}px;padding:5px 6px;display:flex}.bp-tool{width:${M.toolSize}px;height:${M.toolSize}px;position:relative;color:var(--dsw-alias-label-secondary);border-radius:var(--dsw-radius-sm);cursor:pointer;background:0 0;border:0;flex:none;justify-content:center;align-items:center;padding:0;display:inline-flex}.bp-tool:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}.bp-tool:disabled{color:var(--dsw-alias-label-quaternary);cursor:default}.bp-tool[data-pressed='true']{color:var(--dsw-alias-state-business-primary)}.bp-toolWrap{display:inline-flex;flex:none}.bp-tool.bp-toolBusy{color:var(--dsw-alias-state-warn-primary)}.bp-toolBadge{position:absolute;top:1px;right:0;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxxs-11);line-height:11px;pointer-events:none}.bp-tool[data-pressed='true'] .bp-toolBadge{color:var(--dsw-alias-state-business-primary)}.bp-addressBox{flex:auto;min-width:0;position:relative}.bp-address{box-sizing:border-box;width:100%;height:28px;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);padding:0 34px 0 9px}.bp-addressStar{position:absolute;top:0;right:0;width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;border:0;background:0 0;color:var(--dsw-alias-label-secondary);cursor:pointer;padding:0}.bp-addressStar:hover{color:var(--dsw-alias-label-primary)}.bp-addressStar[data-bookmarked='true']{color:var(--dsw-alias-state-business-primary)}.bp-addressStar:disabled{color:var(--dsw-alias-label-quaternary);cursor:default}.bp-addressGo{visibility:hidden;opacity:0;position:absolute;top:0;right:0}.bp-addressGo{transition:opacity .12s;visibility:visible;opacity:1}.bp-addressUnknown{--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-bg-layer-2)}.bp-addressUnknown:focus{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1)}.bp-addressChanged{color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxxs-11);pointer-events:none;background:var(--dsw-alias-bg-layer-2);padding-left:8px;line-height:16px;position:absolute;top:6px;right:34px}.bp-addressBox:focus-within .bp-addressChanged{visibility:hidden;opacity:0}.bp-address:focus{outline:1px solid var(--dsw-alias-state-business-primary);outline-offset:-1px}.bp-frame{background:var(--dsw-alias-bg-base);border:0;flex:auto;width:100%;min-height:0;display:flex}.bp-content{flex:auto;min-width:0;min-height:0;display:flex;position:relative}.bp-viewport{flex:auto;min-width:0;min-height:0;display:flex}.bp-placeholder{pointer-events:none;display:flex;position:absolute;inset:0}.bp-restore{text-align:center;flex-direction:column;align-items:center;gap:10px;padding:24px;display:flex;position:absolute;inset:0;overflow:auto}.bp-restoreLabel{color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);margin:auto 0 0}.bp-restoreTitle{overflow-wrap:anywhere;max-width:100%;font:var(--dsw-font-xs-13);margin:0;font-weight:500}.bp-restoreUrl{overflow-wrap:anywhere;max-width:100%;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);margin:0}.bp-restore>:last-child{flex-shrink:0;margin-bottom:auto}.bp-settingGroupTitle{font-size:16px;line-height:24px;font-weight:500;color:var(--dsw-alias-label-primary);margin:8px 0 0;display:flex;align-items:center}.bp-settingGroupTitle .bp-settingSelect{margin-left:auto}.bp-settingNumber{width:56px}.bp-settingNumber input{text-align:center}.bp-viewportDevice{border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);overflow:hidden;flex:none}.bp-webview{-webkit-app-region:no-drag;border:0;flex:auto;width:100%;min-width:0;height:100%;min-height:0;display:flex}html:has([data-dockkit-pointer]) .bp-webview{pointer-events:none}.bp-start{min-height:0;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xs-13);text-align:center;flex:auto;justify-content:center;align-items:center;padding:24px;display:flex}.bp-failure{color:var(--dsw-alias-state-error-primary);font:var(--dsw-font-xxxs-11);background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);flex:none;padding:6px 12px}.bp-setting{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:16px 0;border-bottom:.5px solid var(--dsw-alias-border-l2)}.bp-settingTitle{margin:0;font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary)}.bp-settingDesc{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}.bp-settingControl{flex:none;min-height:36px;display:flex;align-items:center}.bp-infoButton{display:inline-flex;align-items:center;padding:0;border:0;background:0 0;color:inherit;opacity:.6;cursor:help;margin-left:6px;vertical-align:middle}.bp-infoIcon{display:inline-flex;align-items:center}.bp-infoIcon svg{width:14px;height:14px}.bp-settingSelect{height:32px;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);background:var(--dsw-alias-bg-layer-1) url('data:image/svg+xml,%3Csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"12\" height=\"12\" viewBox=\"0 0 12 12\" fill=\"none\"%3E%3Cpath d=\"M3 4.5L6 7.5L9 4.5\" stroke=\"%2381858C\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/%3E%3C/svg%3E');background-repeat:no-repeat;background-position:right 12px center;background-size:12px 12px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);padding:0 10px;padding-right:32px;appearance:none;-webkit-appearance:none;width:auto;max-width:240px;cursor:pointer}.bp-settingSelect:focus{outline:none;border-color:var(--dsw-alias-state-business-primary)}.bp-saveSaved{font-size:12px;margin-left:6px;color:var(--dsw-alias-state-success-primary)}.bp-saveFailed{font-size:12px;margin-left:6px;color:var(--dsw-alias-state-error-primary)}.bp-titleBadge{flex:none;margin-left:4px;font:var(--dsw-font-xxxs-11);color:var(--dsw-alias-label-tertiary)}.bp-managerOverlay{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb, var(--dsw-alias-bg-mask-1) 45%, transparent)}.bp-managerPanel{display:flex;flex-direction:column;max-height:min(${M.managerPanelMaxHeightPct}%, ${M.managerPanelMaxHeightPx}px);width:min(${M.managerBodyWidth}px,94%);min-width:0;background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);box-shadow:0 8px 24px rgba(0,0,0,.18)}.bp-managerHead{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:.5px solid var(--dsw-alias-border-l2)}.bp-managerHeading{font-size:14px;line-height:22px;font-weight:500;color:var(--dsw-alias-label-primary);flex:1}.bp-managerFoot{display:flex;align-items:center;gap:8px;padding:8px 12px;border-top:.5px solid var(--dsw-alias-border-l2)}.bp-managerDanger{color:var(--dsw-alias-state-error-primary);--dsh-button-outline-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 30%, transparent);--dsw-alias-interactive-bg-hover:color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent)}.bp-managerCount{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:16px;height:16px;padding:0 5px;border-radius:999px;corner-shape:round;font-size:11px;font-weight:500;font-variant-numeric:tabular-nums;line-height:16px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);flex:none}.bp-managerTool{display:inline-flex;align-items:center;justify-content:center;width:${M.managerToolSize}px;height:${M.managerToolSize}px;flex:none;border:0;background:0 0;color:var(--dsh-alias-label-secondary,var(--dsw-alias-label-secondary));cursor:pointer;border-radius:var(--dsw-radius-sm);padding:0}@media (hover: hover){.bp-managerTool:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}}.bp-managerTool.bp-managerToolDanger{color:var(--dsw-alias-state-error-primary)}.bp-managerTool.bp-managerToolDanger:active{background:var(--dsw-alias-interactive-bg-hover-danger,var(--dsw-alias-interactive-bg-hover))}@media (hover: hover){.bp-managerTool.bp-managerToolDanger:hover{color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-interactive-bg-hover-danger,var(--dsw-alias-interactive-bg-hover))}}.bp-managerRow{display:flex;align-items:center;gap:8px;min-height:${M.managerRowHeight}px;padding:3px 12px}@media (hover: hover){.bp-managerRow:hover{background:var(--dsw-alias-interactive-bg-hover)}}.bp-managerInput{width:${M.managerNoteInputWidth}px;flex:none}.bp-managerRow .bp-managerInput{box-sizing:border-box;height:28px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base)}.bp-managerInput input{font:var(--dsw-font-xs-13)}.bp-managerInput input::placeholder{color:var(--dsw-alias-label-tertiary)}.bp-managerInput.bp-managerFolderName{flex:1 1 auto;min-width:0;width:auto}.bp-managerFolderIcon{flex:none;display:inline-flex;color:var(--dsw-alias-label-tertiary)}.bp-managerRow.bp-managerFolder{margin-top:${M.managerGroupGap}px}.bp-managerRow .bp-settingSelect{width:${M.managerSelectMaxWidth}px;flex:none}.bp-managerTitle{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-primary);text-align:left;background:0 0;border:0;padding:0;cursor:default}.bp-managerEmpty{font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-tertiary)}.bp-managerBody{display:flex;flex-direction:column;width:min(${M.managerBodyWidth}px,100%);overflow-y:auto;padding:2px 0}.bp-categoryCard{border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);padding:0 12px;margin:8px 0}.bp-categoryHead{display:flex;align-items:center;gap:8px;width:100%;border:0;background:0 0;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:10px 0}.bp-categoryTitle{font-size:14px;line-height:22px;font-weight:500;color:var(--dsw-alias-label-primary)}.bp-categoryChevron{display:inline-flex;margin-left:auto;color:var(--dsw-alias-label-tertiary);transition:transform 160ms ease}.bp-barDrop{position:fixed;z-index:60;display:flex;flex-direction:column;box-sizing:border-box;width:max-content;min-width:${M.barDropMinWidth}px;max-width:${M.barDropMaxWidth}px;max-height:calc(100vh - 24px);overflow-y:auto;padding:4px;background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);box-shadow:0 4px 14px rgba(0,0,0,.14)}.bp-barDropItem{border:0;background:0 0;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);text-align:left;padding:7px 12px;min-height:30px;border-radius:var(--dsw-radius-sm);cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bp-barDropItem:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}.bp-barDropItem:disabled{color:var(--dsw-alias-label-tertiary);cursor:default}.bp-bookmarkBar{flex:none;display:flex;align-items:center;gap:2px;overflow-x:auto;border-bottom:.5px solid var(--dsw-alias-border-l3);padding:2px 6px}.bp-bookmarkBarItem{border:0;background:0 0;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);padding:3px 10px;border-radius:var(--dsw-radius-sm);cursor:pointer;max-width:${M.bookmarkBarItemMaxWidth}px;min-width:${M.bookmarkBarItemMinWidth}px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bp-bookmarkBarItem:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}.bp-titleIcon{flex:none;margin-right:4px}`

/** Inject the stylesheet once; claimStyles-aligned (data-plugin/data-plugin-css). */
export function injectBrowserPlusStyles(): void {
  if (typeof document === 'undefined') return
  const existing = document.querySelector('style[data-plugin-css="dsh-browser-plus/Browser.module.css"]')
  if (existing !== null) return
  const style = document.createElement('style')
  style.dataset.plugin = 'dsh-browser-plus'
  style.dataset.pluginCss = 'dsh-browser-plus/Browser.module.css'
  style.textContent = browserPlusCssText
  document.head.append(style)
}
