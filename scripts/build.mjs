// Build pipeline (ADR-003): host half via tsc, client half via esbuild wrapped
// in the window.__ModuleLoader__.load factory contract. The wrapper text is the
// tab-indented multiline form of the official 0.2.0-rc.2 tarball artifact
// (docs/evidence/T01.md); ground truth is the tarball, not the tsdown source.
import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

const pkg = JSON.parse(await readFile('package.json', 'utf8'))
// The module-loader registration id is the npm package name (third leg,
// verbatim — ADR-004 package-leg split, takeover 2026-12-20 B7).
const PKG_ID = pkg.name

// Baseline specifiers the browser module table serves; everything else must be
// bundled inline (exact whole-string matches, packages/client/web/src/platform.ts:8-14).
const BASELINE = [
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-dom/client',
  '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-dockkit',
]

async function buildHost() {
  // Host half: real JS + d.ts (the Loader row's package main must exist on
  // disk and inside the tarball — a missing main leaves the plugin inert).
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.build.json'], { stdio: 'inherit' })
  // Client half declarations only (consumed via exports['./client'].types).
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.types.json'], { stdio: 'inherit' })
}

async function buildClient() {
  const result = await build({
    entryPoints: ['src/client/index.ts'],
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    external: BASELINE,
    // The About row embeds the shipped version; unbundled test runs fall back to ''.
    define: { __BROWSER_PLUS_VERSION__: JSON.stringify(pkg.version) },
    minify: false,
    legalComments: 'none',
    // The official artifact ships a dangling sourceMappingURL comment (its map
    // is not in the published files whitelist); emit external maps to mirror it.
    sourcemap: 'external',
    outdir: 'lib',
    write: false,
    logLevel: 'info',
  })
  let body = result.outputFiles.find(file => file.path.endsWith('.js')).text
  // The official factory body carries no "use strict" directive; strip the one
  // esbuild emits so the wrapped module matches the ground truth contract.
  body = body.replace(/^"use strict";\n/, '')
  const header =
    `window.__ModuleLoader__.load({\n` +
    `\tid: "${PKG_ID}",\n` +
    `\tfactory: (require) => {\n` +
    `\t\tvar module = { exports: {} };\n` +
    `\t\tvar exports = module.exports;\n` +
    `\t\tObject.defineProperty(exports, Symbol.toStringTag, { value: "Module" });\n`
  // Ground truth ends at the dangling map comment with NO trailing newline
  // (verified byte-level against the tarball artifact); mirror that exactly.
  const footer = `\t\treturn module.exports;\n\t}\n});\n\n//# sourceMappingURL=client.js.map`
  await mkdir('lib', { recursive: true })
  const sourceMap = result.outputFiles.find(file => file.path.endsWith('.js.map'))
  if (sourceMap !== undefined) await writeFile('lib/client.js.map', sourceMap.text, 'utf8')
  await writeFile('lib/client.js', header + body + footer, 'utf8')
  const built = await readFile('lib/client.js', 'utf8')
  if (!built.startsWith('window.__ModuleLoader__.load({\n')) {
    throw new Error('client.js header contract violated')
  }
}

await buildHost()
await buildClient()
console.log('build ok: lib/index.js + lib/client.js')
