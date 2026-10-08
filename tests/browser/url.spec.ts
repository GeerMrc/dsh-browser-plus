// Address parsing matrix (plan R1): mirrors the official five-value refusal
// union and acceptance shaping. Ground truth: DSH ui-sidebar-browser url.ts.
import { describe, expect, it } from 'vitest'
import { MAX_BROWSER_URL_LENGTH, parseBrowserAddress } from '../../src/client/browser/url.ts'

describe('parseBrowserAddress refusals (five-value union)', () => {
  it('empty and whitespace-only input refuses as empty', () => {
    expect(parseBrowserAddress('')).toEqual({ ok: false, reason: 'empty' })
    expect(parseBrowserAddress('   \t ')).toEqual({ ok: false, reason: 'empty' })
  })

  it('overlong input refuses as invalid (not a distinct reason)', () => {
    expect(parseBrowserAddress('a'.repeat(MAX_BROWSER_URL_LENGTH + 1))).toEqual({ ok: false, reason: 'invalid' })
  })

  it('unparseable candidates refuse as invalid', () => {
    expect(parseBrowserAddress('https://')).toEqual({ ok: false, reason: 'invalid' })
  })

  it('non-HTTP(S) explicit schemes refuse as protocol', () => {
    expect(parseBrowserAddress('ftp://example.com')).toEqual({ ok: false, reason: 'protocol' })
    expect(parseBrowserAddress('javascript:alert(1)')).toEqual({ ok: false, reason: 'protocol' })
    expect(parseBrowserAddress('file:///etc/hosts')).toEqual({ ok: false, reason: 'protocol' })
  })

  it('embedded credentials refuse as credentials', () => {
    expect(parseBrowserAddress('https://user:pass@example.com')).toEqual({ ok: false, reason: 'credentials' })
    expect(parseBrowserAddress('http://user@example.com')).toEqual({ ok: false, reason: 'credentials' })
  })
})

describe('parseBrowserAddress application-origin branches', () => {
  it('matching origin refuses as application-origin', () => {
    expect(parseBrowserAddress('http://127.0.0.1:19387/x', 'http://127.0.0.1:19387/app/')).toEqual({ ok: false, reason: 'application-origin' })
  })

  it("origin 'null' is skipped (access granted)", () => {
    expect(parseBrowserAddress('http://127.0.0.1:19387/x', 'null').ok).toBe(true)
  })

  it('unparseable application origin is skipped (access granted)', () => {
    expect(parseBrowserAddress('http://127.0.0.1:19387/x', '::not-a-url::').ok).toBe(true)
  })

  it('undefined application origin performs no check', () => {
    expect(parseBrowserAddress('http://127.0.0.1:19387/x').ok).toBe(true)
  })
})

describe('parseBrowserAddress acceptance shaping', () => {
  it('bare host is upgraded to https and normalized', () => {
    expect(parseBrowserAddress('example.com')).toEqual({
      ok: true, target: { kind: 'https', url: 'https://example.com/', title: 'example.com' },
    })
  })

  it('host:port is NOT an explicit scheme — upgraded to https and accepted', () => {
    expect(parseBrowserAddress('host:8080')).toEqual({
      ok: true, target: { kind: 'https', url: 'https://host:8080/', title: 'host' },
    })
  })

  it('hostname is lowercased and href canonicalized', () => {
    expect(parseBrowserAddress('Example.COM/Path')).toEqual({
      ok: true, target: { kind: 'https', url: 'https://example.com/Path', title: 'example.com' },
    })
  })

  it('http scheme is preserved', () => {
    expect(parseBrowserAddress('http://neverssl.com')).toEqual({
      ok: true, target: { kind: 'http', url: 'http://neverssl.com/', title: 'neverssl.com' },
    })
  })

  it('digit-leading pseudo-schemes do not match the explicit-scheme rule (upgraded; digits become the host)', () => {
    // '1x://' fails the letter-first scheme regex → upgraded to https → '1x' parses as host.
    expect(parseBrowserAddress('1x://a')).toEqual({
      ok: true, target: { kind: 'https', url: 'https://1x//a', title: '1x' },
    })
  })
})
