// Lightweight lint: file hygiene rules for this repo (trailing newline, no CRLF,
// no console.log/info/debug in src/ — warn/error stay legal runtime visibility).
// Heavy static analysis is typecheck; keeping lint cheap keeps the four-command
// loop fast.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { runI18nGate } from './gate-i18n.mjs'

const SOURCE_ROOTS = ['src']
let failures = 0

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(path)
    else yield path
  }
}

for (const root of SOURCE_ROOTS) {
  for await (const path of walk(root)) {
    const text = await readFile(path, 'utf8')
    if (text.includes('\r')) {
      failures += 1
      console.error(`FAIL: ${path} contains CR`)
    }
    if (!text.endsWith('\n') || text.endsWith('\n\n')) {
      failures += 1
      console.error(`FAIL: ${path} must end with exactly one trailing newline`)
    }
    // warn/error are legitimate runtime visibility (e.g. the ADR-0007 shortcut
    // fallback); log/info/debug are stray debugging.
    if (/console\.(log|info|debug)\(/.test(text)) {
      failures += 1
      console.error(`FAIL: ${path} contains console.log/info/debug`)
    }
  }
}

// i18n copy gate (T24): CJK-only-in-locales / literal key completeness / dead keys.
for (const violation of await runI18nGate()) {
  failures += 1
  console.error(`FAIL: ${violation}`)
}

if (failures > 0) process.exit(1)
console.log('lint ok')
