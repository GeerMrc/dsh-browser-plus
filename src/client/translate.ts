/** Translation-facing pure helpers (T24); the injection engines arrive in P3. */

/**
 * The default translation target language follows the DSH locale: zh maps to
 * Simplified Chinese, everything else to English (same mapping as the official
 * ui-settings-account language row).
 * @param activeLocale - the currently active DSH locale id.
 * @returns a BCP 47 target consumed by the P3 translation subsystem.
 */
export function defaultTargetLanguage(activeLocale: string): string {
  return activeLocale === 'zh' ? 'zh-CN' : 'en'
}
