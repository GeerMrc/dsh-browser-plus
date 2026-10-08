// i18n copy gate (T24): product copy lives only in locales.ts — no CJK
// literals anywhere else in src, every literal t() key must exist there, and
// no locale key may be dead. Template dynamic prefixes (t(`error.${x}`))
// keep their whole key family alive. Pure faces are exported for the spec;
// lint.mjs invokes runI18nGate so the four-command surface stays unchanged.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff]/

/** @param text - locales.ts content. @returns the zh dictionary keys. */
export function localeKeysOf(text) {
  const start = text.indexOf('const zh = {')
  const end = text.indexOf('} as const', start)
  if (start < 0 || end < 0) throw new Error('locales.ts shape changed: zh dictionary not found')
  return [...text.slice(start, end).matchAll(/'([^']+)':/g)].map((match) => match[1])
}

/**
 * @param sources - { path, text } pairs (locales.ts included or not; callers filter).
 * @returns literal keys used via t('k') / ternary branches, plus dynamic template prefixes.
 */
export function usagesOf(sources) {
  const literals = new Set()
  const dynamicPrefixes = new Set()
  for (const { text } of sources) {
    for (const match of text.matchAll(/\bt\(\s*'([^']+)'/g)) literals.add(match[1])
    for (const match of text.matchAll(/\bt\(\s*`([^`$]*)\$\{/g)) dynamicPrefixes.add(match[1])
    for (const match of text.matchAll(/\bt\(\s*[^()`]*\?\s*'([^']+)'\s*:\s*'([^']+)'/g)) {
      literals.add(match[1])
      literals.add(match[2])
    }
  }
  return { literals: [...literals], dynamicPrefixes: [...dynamicPrefixes] }
}

/**
 * @param sources - every src file as { path, text }.
 * @param localesText - locales.ts content.
 * @param localesPath - the locales.ts path inside sources (CJK-exempt, usage-exempt).
 * @returns violation strings; empty means the gate passes.
 */
export function i18nViolations({ sources, localesText, localesPath }) {
  const violations = []
  for (const { path, text } of sources) {
    if (path === localesPath) continue
    if (CJK.test(text)) violations.push(`${path}: CJK literal outside ${localesPath}`)
  }
  const keys = new Set(localeKeysOf(localesText))
  const others = sources.filter((entry) => entry.path !== localesPath)
  const { literals, dynamicPrefixes } = usagesOf(others)
  for (const key of literals) {
    if (!keys.has(key)) violations.push(`unknown locale key used: ${key}`)
  }
  for (const key of keys) {
    const alive = literals.includes(key) || dynamicPrefixes.some((prefix) => key.startsWith(prefix))
    if (!alive) violations.push(`dead locale key: ${key}`)
  }
  return violations
}

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(path)
    else yield path
  }
}

/**
 * Run the gate over the real src tree.
 * @param root - source root (default src).
 * @returns violation strings; empty means pass.
 */
export async function runI18nGate(root = 'src') {
  const sources = []
  for await (const path of walk(root)) sources.push({ path, text: await readFile(path, 'utf8') })
  return i18nViolations({ sources, localesText: sources.find((entry) => entry.path === join(root, 'client/locales.ts'))?.text ?? '', localesPath: join(root, 'client/locales.ts') })
}
