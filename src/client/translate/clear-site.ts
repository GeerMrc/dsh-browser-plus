/** In-page site-data clearing (plan-015 T52): clears what page JS can reach
 * for the CURRENT ORIGIN — localStorage, sessionStorage, IndexedDB,
 * CacheStorage, service-worker registrations, and non-httpOnly cookies at path=/ (deeper-path cookies survive) — then
 * the caller reloads so the cleared state is visible. The HTTP cache and
 * httpOnly cookies are main-process session state (upstream bridge request);
 * guest partitions are process-memory anyway (restart clears everything). */
import type { BrowserPlusPageChannel } from '../browser/frame.ts'

/** The clearing script (plain source; kept assertion-friendly for specs). */
export const CLEAR_SITE_DATA_SCRIPT = `(async function(){
  var cleared = 0
  try { localStorage.clear(); cleared++ } catch(e) {}
  try { sessionStorage.clear(); cleared++ } catch(e) {}
  try {
    var keys = await indexedDB.databases()
    for (var i = 0; i < keys.length; i++) { await indexedDB.deleteDatabase(keys[i].name); cleared++ }
  } catch(e) {}
  try {
    var cacheKeys = await caches.keys()
    for (var j = 0; j < cacheKeys.length; j++) { await caches.delete(cacheKeys[j]); cleared++ }
  } catch(e) {}
  try {
    var regs = await navigator.serviceWorker.getRegistrations()
    for (var k = 0; k < regs.length; k++) { await regs[k].unregister(); cleared++ }
  } catch(e) {}
  try {
    var cookies = document.cookie.split(';')
    for (var m = 0; m < cookies.length; m++) {
      var name = cookies[m].split('=')[0].trim()
      if (name === '') continue
      document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/'
      cleared++
    }
  } catch(e) {}
  return { cleared: cleared }
})()`

/**
 * Clear the current origin's JS-reachable site data.
 * @param channel - the carrier's in-page execution surface.
 * @returns how many storage buckets were cleared.
 */
export async function clearSiteData(channel: BrowserPlusPageChannel): Promise<number> {
  const result = await channel.runInPage(CLEAR_SITE_DATA_SCRIPT) as { cleared: number } | undefined
  return result?.cleared ?? 0
}
