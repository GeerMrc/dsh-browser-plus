/** Guest-page language override (plan-015 T51): defines navigator.language/
 * languages from the persisted preference. JS-detection layer only — the
 * Accept-Language HTTP header is a host-session control (upstream request);
 * early first-paint scripts may read the true value before this runs. */
import type { BrowserPlusPageChannel } from '../browser/frame.ts'

/** The injected override expression source (kept plain for spec asserts). */
export const LANGUAGE_OVERRIDE_SCRIPT = (language: string): string =>
  `(function(){var v=${JSON.stringify([language])};try{Object.defineProperty(navigator,'language',{get:function(){return v[0]}});Object.defineProperty(navigator,'languages',{get:function(){return v.slice()}})}catch(e){}})()`

/**
 * Apply the language override in the live guest.
 * @param channel - the carrier's in-page execution surface.
 * @param language - the BCP 47 tag ('' clears to the engine default).
 */
export async function injectPageLanguage(channel: BrowserPlusPageChannel, language: string): Promise<void> {
  await channel.runInPage(LANGUAGE_OVERRIDE_SCRIPT(language))
}
