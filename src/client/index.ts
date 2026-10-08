// Client half entry, served at /plugins/dsh-browser-plus/client.js and loaded
// by the DSH browser module loader. The build wraps this module in the
// window.__ModuleLoader__.load factory contract (ADR-003).
// T00 scope: minimal loadable module. T01 adds the 'browser' tab registration
// and the browserPlus.new shortcut.
export const inject: string[] = []

export function apply(): void {}
