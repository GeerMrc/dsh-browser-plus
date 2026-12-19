// Bundle product assertions (plan R1/R5): factory contract shape, id, purity
// (every require() target is a baseline specifier), named exports presence,
// and — critically — that the declared host entry actually exists on disk
// (a missing package main leaves the plugin inert while all other checks stay
// green; caught by Session 01 stage-4 review). Since T30 the host half also
// imports local modules (./translate/*.js): the pack self-containment check
// below fails the gate whenever a packed host file imports a path the tarball
// whitelist does not carry (Session 04 stage-4 P1 — local-disk checks are
// blind to this; only the npm pack file list sees it).
import { readFile } from 'node:fs/promises'
import { access } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

async function exists(path) {
  try { await access(path); return true } catch { return false }
}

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

// Product-presence assertions: manifest declarations must match built output.
const hostPresent = await exists('lib/index.js')
assert(hostPresent, 'lib/index.js (host entry / package main) exists — missing main = inert plugin')
if (hostPresent) {
  const host = await readFile('lib/index.js', 'utf8')
  assert(host.includes('function apply'), 'host entry exports apply')
}
assert(await exists('lib/index.d.ts'), 'lib/index.d.ts exists (exports["."].types)')
assert(await exists('lib/types/client/index.d.ts'), 'lib/types/client/index.d.ts exists (exports["./client"].types)')

assert(client.startsWith('window.__ModuleLoader__.load({\n'), 'factory opening line')
// The registration id is the package name (third leg, verbatim; scoped since B7).
{
  const pkg = JSON.parse(await readFile('package.json', 'utf8'))
  assert(client.includes(`\tid: "${pkg.name}",\n`), `id line (tab-indented, package name ${pkg.name})`)
}
assert(client.includes('factory: (require) => {'), 'factory signature')
assert(client.includes('Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });'), 'ESM interop marker')
assert(client.endsWith('\t\treturn module.exports;\n\t}\n});\n\n//# sourceMappingURL=client.js.map'), 'factory closing (dangling map comment, no trailing newline — mirrors ground truth)')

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

// Pack self-containment: every relative import of every packed host-side JS
// file must itself be packed, or the installed copy dies on MODULE_NOT_FOUND.
const packListing = execFileSync('npm', ['pack', '--dry-run', '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
const packed = new Set(JSON.parse(packListing)
  .flatMap(entry => entry.files.map(file => file.path.replace(/^\.\//u, ''))))
/** Resolve one relative import against its importing file's directory. */
const resolveFrom = (importer, specifier) => {
  const normalized = specifier.replace(/^\.\//u, '')
  const directory = importer.split('/').slice(0, -1).join('/')
  return directory === '' ? normalized : `${directory}/${normalized}`
}
const RELATIVE_IMPORT = /from\s+"(\.[^"]+)"/g
for (const path of [...packed].sort()) {
  if (!path.startsWith('lib/') || !path.endsWith('.js') || path === 'lib/client.js') continue
  const source = await readFile(path, 'utf8')
  for (const match of source.matchAll(RELATIVE_IMPORT)) {
    const resolved = resolveFrom(path, match[1])
    assert(packed.has(resolved), `packed host file ${path} imports "${match[1]}" which the tarball does not carry`)
  }
}

if (failures > 0) {
  console.error(`gate:bundle failed with ${failures} violation(s)`)
  process.exit(1)
}
console.log('gate:bundle ok')
