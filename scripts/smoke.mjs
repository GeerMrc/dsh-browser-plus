#!/usr/bin/env node
/**
 * End-to-end install smoke (F-1', the B10a flow as a script): pack the
 * current tree, install the tarball into a throwaway DSH_HOME profile
 * through the real host CLI, assert the composed profile carries our
 * patch rows, remove it, and assert the composition is clean again.
 *
 * What each step pins (and the regression it would catch):
 *   - `npm pack` + absolute-path install: the install channel users hit
 *     (`plugin add <tarball>` runs pnpm with the PROFILE directory as cwd,
 *     so a relative tarball path fails misleadingly — the B10a lesson).
 *   - dump-config composition: the insert row (`id: dsh-browser-plus`,
 *     package-leg name) and the desktop-only gate expression land in the
 *     composed tree; the `ui-sidebar-browser not found` stderr note is
 *     expected on non-desktop templates (the takeover row targets the
 *     desktop stack, ADR-001).
 *   - remove + re-dump: zero `browser-plus` rows remain (composition
 *     cleanliness), the profile package.json carries no reference
 *     (dependency cleanliness), and the temp home + tarball are deleted
 *     (filesystem cleanliness — the leak checks never touch the real
 *     user home: every child gets DSH_HOME pointed at the temp dir).
 *
 * The host CLI is resolved as: $DSH_BIN, then the macOS application
 * bundle path, then `dsh` on PATH. Fail-closed: any step's nonzero exit
 * reports and exits 1, leaving nothing behind (cleanup runs regardless).
 *
 * @module smoke
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const profile = 'smoke'

/** Locate the host CLI: $DSH_BIN override, the macOS app bundle, then PATH. */
function resolveDsh() {
  const candidates = [process.env.DSH_BIN, '/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh', 'dsh']
  for (const candidate of candidates) {
    if (candidate === undefined || candidate === '') continue
    try {
      execFileSync(candidate, ['--version'], { stdio: 'pipe', timeout: 30_000 })
      return candidate
    } catch {
      // not runnable here — try the next candidate
    }
  }
  throw new Error('no runnable dsh CLI (set $DSH_BIN to the host cli/bin/dsh)')
}

/** Run one command with DSH_HOME pointed at the isolated home; any nonzero
 *  exit is a smoke failure — report the captured output and rethrow. */
function run(command, args, env, label) {
  try {
    return execFileSync(command, args, { cwd: root, env, encoding: 'utf8', timeout: 300_000 })
  } catch (error) {
    const detail = `${error?.stdout ?? ''}${error?.stderr ?? ''}`.trim()
    throw new Error(`${label} failed (exit ${error?.status ?? '?'}): ${detail.slice(0, 2000)}`)
  }
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const home = mkdtempSync(join(tmpdir(), 'bp-smoke.'))
try {
  const dsh = resolveDsh()
  const env = { ...process.env, DSH_HOME: join(home, 'home') }

  const packed = JSON.parse(run('npm', ['pack', '--json', '--pack-destination', home], env, 'npm pack'))
  const tarball = join(home, packed[0].filename)

  run(dsh, ['plugin', '--profile', profile, 'add', tarball], env, 'plugin add')
  // dump-config composes WITHOUT mounting: the desktop-only gate expression is
  // evaluated at boot, so the smoke profile (base template) shows the rows the
  // same way the desktop profile does.
  const installed = run(dsh, ['--profile', profile, '--dump-config'], env, 'dump-config after add')
  const problems = []
  for (const expected of [`# == ${pkg.name}`, `- id: dsh-browser-plus`, `  name: '${pkg.name}'`, "  disabled: !!js ctx.get('profileContext')?.name !== 'desktop'"]) {
    if (!installed.includes(expected)) problems.push(`composed dump lacks: ${expected}`)
  }
  if (problems.length > 0) throw new Error(problems.join('\n'))

  run(dsh, ['plugin', '--profile', profile, 'remove', pkg.name], env, 'plugin remove')
  const removed = run(dsh, ['--profile', profile, '--dump-config'], env, 'dump-config after remove')
  if (removed.includes('browser-plus')) throw new Error('composed dump still mentions browser-plus after remove')
  const profileManifest = readFileSync(join(home, 'home', 'profiles', profile, 'package.json'), 'utf8')
  if (profileManifest.includes(pkg.name)) throw new Error(`profile package.json still depends on ${pkg.name} after remove`)
  const nodeModules = join(home, 'home', 'profiles', profile, 'node_modules')
  if (readdirSync(nodeModules).some((entry) => entry.includes('browser-plus'))) throw new Error('profile node_modules retains a browser-plus directory after remove')

  console.log(`smoke ok: ${pkg.name}@${pkg.version} installed, composed, and removed cleanly (profile ${profile})`)
} finally {
  rmSync(home, { recursive: true, force: true })
}
