/** External-window opening shared by the toolbar button and the context menu. */

/**
 * Open a target outside the harness in a new browser window.
 * @param url - validated external address.
 */
export function openExternalWindow(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer')
}
