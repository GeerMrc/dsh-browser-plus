// T30 client-side handwritten contribution: wire contract against the host
// method's real parameter names (the SRC gateway parses Function.toString),
// strict codec modes, and the zero-dependency validators the codecs install.
import { describe, expect, it } from 'vitest'
import { isTypertRemoteSegment } from '@deepseek-ai/dsh-typert-protocol'
import { BrowserPlusTranslateService } from '../src/translate/service.ts'
import {
  browserPlusTranslateContribution,
  translateFaceFromNamespace,
  type BrowserPlusTranslateNamespace,
} from '../src/client/remote-translate.ts'

/** The same first-order parse the gateway applies to host method sources. */
function hostParameterNames(): readonly string[] {
  const source = Function.prototype.toString.call(BrowserPlusTranslateService.prototype.translate)
  const open = source.indexOf('(')
  const close = source.indexOf(')', open + 1)
  return source.slice(open + 1, close).trim().split(',').map(part => part.trim())
}

describe('browserPlusTranslateContribution (wire contract)', () => {
  it('declares one direct descriptor for the translate method', () => {
    expect(browserPlusTranslateContribution.package).toBe('dsh-browser-plus')
    expect(browserPlusTranslateContribution.descriptors).toHaveLength(1)
    const [descriptor] = browserPlusTranslateContribution.descriptors
    expect(descriptor).toMatchObject({
      id: 'dsh-browser-plus#translate',
      service: 'browserPlusTranslate',
      namespace: 'browserPlusTranslate',
      method: 'translate',
      invocation: { kind: 'direct' },
      cancellation: { parameter: 'signal' },
    })
  })

  it('keeps every codec strict (requireStrictInputs contract)', () => {
    const [descriptor] = browserPlusTranslateContribution.descriptors
    for (const parameter of descriptor!.parameters) {
      expect(parameter.codec.mode, parameter.name).toBe('strict')
    }
    expect(descriptor!.result.mode).toBe('strict')
  })

  it('wire fields match the host method source parameters (SRC parameter-name parse)', () => {
    const names = hostParameterNames()
    expect(names).toEqual(['request', 'signal'])
    const [descriptor] = browserPlusTranslateContribution.descriptors
    expect(descriptor!.parameters.map(parameter => parameter.wire)).toEqual(['request'])
    expect(descriptor!.parameters[0]!.name).toBe('request')
    expect(names.at(-1)).toBe(descriptor!.cancellation?.parameter)
  })

  it('uses a wire-valid namespace and service key', () => {
    const [descriptor] = browserPlusTranslateContribution.descriptors
    expect(isTypertRemoteSegment(descriptor!.namespace)).toBe(true)
    expect(isTypertRemoteSegment(descriptor!.service)).toBe(true)
  })
})

describe('handwritten strict codec validators (zero-dependency)', () => {
  const requestCodec = () => {
    const [descriptor] = browserPlusTranslateContribution.descriptors
    const codec = descriptor!.parameters[0]!.codec
    if (codec.mode !== 'strict') throw new Error('request codec is not strict')
    return codec
  }
  const resultCodec = () => {
    const [descriptor] = browserPlusTranslateContribution.descriptors
    const codec = descriptor!.result
    if (codec.mode !== 'strict') throw new Error('result codec is not strict')
    return codec
  }

  it('accepts a well-formed request unchanged', () => {
    const value = { segments: ['a', 'b'], target: 'zh-CN', provider: 'google-free', deeplKey: undefined }
    expect(requestCodec().create().parse(value)).toEqual(value)
  })

  it('rejects malformed requests', () => {
    const parse = (value: unknown) => requestCodec().create().parse(value)
    expect(() => parse(undefined)).toThrow()
    expect(() => parse({})).toThrow()
    expect(() => parse({ segments: [], target: 'zh-CN', provider: 'google-free' })).toThrow()
    expect(() => parse({ segments: ['a'], target: '', provider: 'google-free' })).toThrow()
    expect(() => parse({ segments: ['a'], target: 'zh-CN', provider: 'bing' })).toThrow()
    expect(() => parse({ segments: [1], target: 'zh-CN', provider: 'deepl' })).toThrow()
    expect(() => parse({ segments: ['a'], target: 'zh-CN', provider: 'deepl', deeplKey: 5 })).toThrow()
    expect(parse({ segments: ['a'], target: 'zh-CN', provider: 'dsh-llm', llmModel: 'p/m' })).toMatchObject({ provider: 'dsh-llm', llmModel: 'p/m' })
    expect(() => parse({ segments: ['a'], target: 'zh-CN', provider: 'dsh-llm', llmModel: 7 })).toThrow()
  })

  it('accepts a well-formed result and rejects malformed ones', () => {
    const parse = (value: unknown) => resultCodec().create().parse(value)
    expect(parse({ translations: ['你'], provider: 'google-free' })).toEqual({ translations: ['你'], provider: 'google-free' })
    expect(() => parse({ translations: 'nope', provider: 'google-free' })).toThrow()
    expect(() => parse({ translations: ['a'], provider: 'x' })).toThrow()
  })
})

describe('translateFaceFromNamespace', () => {
  it('delegates to the mounted namespace method and returns its RemoteResult', async () => {
    const calls: unknown[][] = []
    const namespace: BrowserPlusTranslateNamespace = {
      translate: (...args: unknown[]) => {
        calls.push(args)
        return Promise.resolve({ ok: true, value: { translations: ['你好'], provider: 'google-free' } })
      },
    }
    const face = translateFaceFromNamespace(namespace)
    const signal = new AbortController().signal
    const result = await face.translate({ segments: ['hello'], target: 'zh-CN', provider: 'google-free' }, signal)
    expect(result).toEqual({ ok: true, value: { translations: ['你好'], provider: 'google-free' } })
    expect(calls[0]![0]).toEqual({ segments: ['hello'], target: 'zh-CN', provider: 'google-free' })
    expect(calls[0]![1]).toBe(signal)
  })

  it('folds a thrown namespace error into the error branch', async () => {
    const namespace: BrowserPlusTranslateNamespace = {
      translate: () => Promise.reject(new Error('offline')),
    }
    const face = translateFaceFromNamespace(namespace)
    const result = await face.translate({ segments: ['hello'], target: 'zh-CN', provider: 'google-free' })
    expect(result.ok).toBe(false)
  })
})
