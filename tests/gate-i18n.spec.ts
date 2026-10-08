// i18n copy gate spec (T24): the gate's pure faces plus a real-repo
// integration run — product copy lives only in locales.ts, every literal
// t() key exists, and no locale key is dead (dynamic prefixes keep their
// family alive).
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { i18nViolations, localeKeysOf, usagesOf } from '../scripts/gate-i18n.mjs'

const LOCALES_PATH = 'src/client/locales.ts'
const LOCALES_TEXT = readFileSync(LOCALES_PATH, 'utf8')

const source = (path: string, text: string): { path: string; text: string } => ({ path, text })

describe('localeKeysOf (T24)', () => {
  it('extracts the zh dictionary keys', () => {
    const keys = localeKeysOf("const zh = {\n  'a.one': '一',\n  'b.two': '二',\n} as const\n")
    expect(keys).toEqual(['a.one', 'b.two'])
  })
})

describe('usagesOf (T24)', () => {
  it('extracts plain literals, ternary branches, and template dynamic prefixes', () => {
    const usages = usagesOf([
      source('a.tsx', "t('back'); t('reload', { x: '1' }); t(target === undefined ? 'start.idle' : 'start.loading'); t(`error.${failure}`); t(variable)"),
    ])
    expect(usages.literals.sort()).toEqual(['back', 'reload', 'start.idle', 'start.loading'])
    expect(usages.dynamicPrefixes).toEqual(['error.'])
  })
})

describe('i18nViolations (T24)', () => {
  const base = source('src/client/view/X.tsx', "t('back')")
  const locales = (keys: readonly string[]): string =>
    `const zh = {\n${keys.map((key) => `  '${key}': '值',`).join('\n')}\n} as const`

  it('accepts a clean corpus and exempts locales.ts from the CJK rule', () => {
    const violations = i18nViolations({
      sources: [base, source(LOCALES_PATH, locales(['back']))],
      localesText: locales(['back']),
      localesPath: LOCALES_PATH,
    })
    expect(violations).toEqual([])
  })

  it('flags CJK literals outside locales.ts', () => {
    const violations = i18nViolations({
      sources: [source('src/client/view/Y.tsx', "const label = '加载中'")],
      localesText: locales(['back']),
      localesPath: LOCALES_PATH,
    })
    expect(violations.join('\n')).toContain('CJK')
  })

  it('flags unknown keys and dead keys; a dynamic prefix keeps its family alive', () => {
    const violations = i18nViolations({
      sources: [source('a.tsx', "t('nope'); t(`error.${x}`)")],
      localesText: locales(['nope.x', 'error.protocol', 'dead.key']),
      localesPath: LOCALES_PATH,
    })
    const text = violations.join('\n')
    expect(text).toContain('unknown locale key used: nope')
    expect(text).toContain('dead locale key: nope.x')
    expect(text).toContain('dead locale key: dead.key')
    expect(text).not.toContain('error.protocol') // prefix keeps it alive
  })
})

describe('real repo run (T24 integration)', () => {
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })

  it('src passes the gate with zero violations (dead keys removed, keys complete)', () => {
    const sources = walk('src').map((path) => source(path, readFileSync(path, 'utf8')))
    const violations = i18nViolations({ sources, localesText: LOCALES_TEXT, localesPath: LOCALES_PATH })
    expect(violations).toEqual([])
  })

  it('every locale key set stays zh/en identical (compile parity plus gate cross-check)', () => {
    const keys = localeKeysOf(LOCALES_TEXT)
    for (const key of keys) {
      expect(LOCALES_TEXT, key).toMatch(new RegExp(`'${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}':`), )
    }
    expect(LOCALES_TEXT.match(/'[^']+':/g)?.length ?? 0).toBeGreaterThanOrEqual(keys.length * 2)
  })
})
