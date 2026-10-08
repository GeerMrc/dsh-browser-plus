// Bundle product assertions (plan R1/R5): factory contract shape, id, purity
// (every require() target is a baseline specifier), and named exports presence.
// Red on violation; run via `pnpm gate:bundle` and wired into CI later.
import { readFile } from 'node:fs/promises'

const BASELINE = new Set([
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-dom/client',
  '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-dockkit',
])

const REQUIRE = /require\("([^"]+)"\)/g

let failures = 0
function assert(cond, message) {
  if (!cond) {
    failures += 1
    console.error(`FAIL: ${message}`)
  }
}

const client = await readFile('lib/client.js', 'utf8')

assert(client.startsWith('window.__ModuleLoader__.load({\n'), 'factory opening line')
assert(client.includes('\tid: "dsh-browser-plus",\n'), 'id line (tab-indented, package name)')
assert(client.includes('factory: (require) => {'), 'factory signature')
assert(client.includes('Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });'), 'ESM interop marker')
assert(client.endsWith('\t\treturn module.exports;\n\t}\n});\n\n//# sourceMappingURL=client.js.map\n'), 'factory closing (mirrors ground-truth dangling map comment)')

for (const match of client.matchAll(REQUIRE)) {
  assert(BASELINE.has(match[1]), `non-baseline require("${match[1]}") must be bundled inline`)
}
// Export presence is form-agnostic: tsdown emits `exports.x = x` assignments
// while esbuild emits an `__export(<name>, { x: () => ... })` getter map; the
// module loader only requires the properties to exist on module.exports.
const hasExport = (client, name) =>
  new RegExp(`exports\\.${name} = `).test(client) ||
  new RegExp(`__export\\([^)]*,\\s*\\{[^}]*\\b${name}:\\s*\\(\\)\\s*=>`).test(client)
assert(hasExport(client, 'apply'), 'named export apply')
assert(hasExport(client, 'inject'), 'named export inject')

if (failures > 0) {
  console.error(`gate:bundle failed with ${failures} violation(s)`)
  process.exit(1)
}
console.log('gate:bundle ok')
