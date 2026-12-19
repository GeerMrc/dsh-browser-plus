// Package manifest assertions (plan R5): the four identity strings, the dsh
// declarations, the files whitelist, and peer ranges stay under test so silent
// drift fails loudly instead of breaking the install path at runtime.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))

describe('package identity (ADR-004, package-leg split since takeover B7)', () => {
  it('npm package name is scoped; the loader row keeps the dsh-browser-plus id and follows the package name', () => {
    // Ruling 0: the bare name is taken by an unrelated third-party 0.5.x
    // line; publishing moved to the @maricgeer scope. The cordis row id
    // (and the settings namespace derived from it) stays dsh-browser-plus;
    // the patch insert `name` leg and the module-loader registration id
    // follow the package name verbatim.
    expect(pkg.name).toBe('@maricgeer/dsh-browser-plus')
    expect(pkg.exports['./client'].default).toBe('./lib/client.js')
  })

  it('dsh.client.inject lists package names, not patch row ids', () => {
    expect(pkg.dsh.client.inject).toEqual([
      '@deepseek-ai/dsh-api-workspace-controller',
      '@deepseek-ai/dsh-client-ui-sidebar-right',
      '@deepseek-ai/dsh-client-ui-session',
    ])
    expect(pkg.dsh.client.platform).toBe('web')
  })

  it('bundle patch ships in files and is declared', () => {
    expect(pkg.dsh.bundle.patch).toEqual(['./cordis.patch.yml'])
    expect(pkg.files).toContain('cordis.patch.yml')
    expect(pkg.files).toContain('lib/index.js')
    expect(pkg.files).toContain('lib/client.js')
  })

  it('peers use real semver ranges (install-time compatibility check)', () => {
    // Explicit interval, never a caret/tilde upper bound: prerelease sentinels
    // (^X-rc.N desugars to <(X+1)-0) reject every next-line rc the day it
    // ships (R25/E-13). The interval admits the whole 0.3.x line.
    expect(pkg.peerDependencies['@deepseek-ai/dsh-app-boot']).toBe('>=0.3.0-rc.1 <0.4.0')
    expect(pkg.peerDependencies['@deepseek-ai/cordis']).toBe('~4.2.0')
  })

  it('engines.dsh declares the admission range and mirrors the app-boot peer (R25)', () => {
    // engines.dsh is the host admission's decisive field: when present it
    // arbitrates alone and all peers are ignored. Same value as the app-boot
    // peer keeps the npm-toolchain face honest too.
    expect(pkg.engines.dsh).toBe('>=0.3.0-rc.1 <0.4.0')
  })

  it('host runtime dependency and settings types are declared (T23)', () => {
    // Host half ships unbundled tsc output; the installed copy resolves
    // schemastery from the profile's node_modules (dsh-websearch precedent).
    expect(pkg.dependencies['@deepseek-ai/schemastery']).toBe('^3.18.4')
    // ui-settings is build-time only (type imports erase; not in the baseline).
    expect(pkg.devDependencies['@deepseek-ai/dsh-client-ui-settings']).toBe('0.3.0-rc.1')
  })

  it('typert-protocol is a pinned runtime dependency of the host half (T30)', () => {
    // Same resolution reasoning as schemastery: the host module imports
    // TypertRemoteService/Remote at runtime and runs from the profile's
    // node_modules; peer-only would rely on transitive hoisting. The pin
    // tracks the takeover host line (rc.2 -> rc.5 -> 0.3.0-rc.1 via R22/R25);
    // wire fields stay pinned by tests/remote-descriptors.spec.ts.
    expect(pkg.dependencies['@deepseek-ai/dsh-typert-protocol']).toBe('0.3.0-rc.1')
    expect(pkg.devDependencies['@deepseek-ai/dsh-typert-protocol']).toBe('0.3.0-rc.1')
  })

  it('dsh-llm is a type-only devDependency for the dsh-llm provider face (T38)', () => {
    expect(pkg.devDependencies['@deepseek-ai/dsh-llm']).toBe('0.3.0-rc.1')
    expect(pkg.dependencies['@deepseek-ai/dsh-llm']).toBeUndefined()
  })

  it('has a description for the Plugins page', () => {
    expect(pkg.description.length).toBeGreaterThan(10)
  })

  it('the tarball whitelist carries every host-half artifact (T30 stage-4 P1)', () => {
    // lib/index.js imports ./translate/*.js after rewriteRelativeImportExtensions;
    // a whitelist gap ships a broken install (MODULE_NOT_FOUND host half).
    expect(pkg.files).toContain('lib/translate/*.js')
    expect(pkg.files).toContain('lib/translate/*.d.ts')
  })

  it('plugin detail page ships: bilingual cards and locale dir in files, exports expose locale (takeover 2026-12-20 B6)', () => {
    // The host resolves the detail card through locale/<lang>.json and reads
    // locale files through the exports map — either leg missing silently
    // falls the page back to the README.
    expect(pkg.files).toContain('docs/plugin-page.zh.md')
    expect(pkg.files).toContain('docs/plugin-page.en.md')
    expect(pkg.files).toContain('locale')
    expect(pkg.exports['./locale/*.json']).toBe('./locale/*.json')
  })

  it('locale files parse, carry the meta trio, and point at real cards (B6)', () => {
    for (const lang of ['zh', 'en']) {
      const raw = readFileSync(`locale/${lang}.json`, 'utf8')
      expect(raw.charCodeAt(0), `${lang}: no UTF-8 BOM`).not.toBe(0xfeff)
      const parsed = JSON.parse(raw) as { meta: { title: string; description: string; detail: string } }
      expect(parsed.meta.title).toBe('dsh-browser-plus')
      expect(parsed.meta.description.length).toBeGreaterThan(10)
      expect(() => readFileSync(parsed.meta.detail, 'utf8')).not.toThrow()
    }
  })
})

describe('cordis.patch.yml (T00 insert-only scope, ADR-001)', () => {
  const patch = readFileSync('cordis.patch.yml', 'utf8')

  it('inserts our row with the desktop-only disabled expression', () => {
    expect(patch).toContain('id: dsh-browser-plus')
    expect(patch).toContain("name: \"@maricgeer/dsh-browser-plus\"")
    expect(patch).toContain('ctx.get(\'profileContext\')?.name !== \'desktop\'')
  })

  it('disables the official row (T02 takeover override, no name guard)', () => {
    expect(patch).toMatch(/- id:\s*ui-sidebar-browser\b\s*\n\s*disabled:\s*true/)
    // The override must not carry a name: a mismatching name silently skips.
    expect(patch).not.toMatch(/- id:\s*ui-sidebar-browser\b[^\n]*name:/)
  })
})
