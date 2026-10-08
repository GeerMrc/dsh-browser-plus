/** Typed surface of the i18n copy gate for the spec (JSDoc-typed .mjs faces). */
export interface CopySource {
  readonly path: string
  readonly text: string
}
export declare function localeKeysOf(text: string): string[]
export declare function usagesOf(sources: readonly CopySource[]): { literals: string[]; dynamicPrefixes: string[] }
export declare function i18nViolations(input: { sources: readonly CopySource[]; localesText: string; localesPath: string }): string[]
export declare function runI18nGate(root?: string): Promise<string[]>
