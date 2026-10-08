/** Assemble Electron navigation and presentation behind the shared page interface. */
import type { DesktopBrowserBridge } from '../../types.ts'
import type { BrowserPlusPage, BrowserPlusPageOptions } from '../browser/page.ts'
import { ElectronPlusWebViewImpl } from './frame.ts'
import { ElectronPlusPresentation } from './presentation.ts'

/**
 * Assemble an idle Electron provider; guest creation waits for mounting and navigation.
 * @param options - checkpoint and source-tab callbacks.
 * @param bridge - desktop-only transport.
 * @param workspace - storage account resolver.
 * @returns separate navigation and presentation faces.
 */
export function createElectronPlusPage(options: BrowserPlusPageOptions, bridge: DesktopBrowserBridge,
  workspace: (signal: AbortSignal) => Promise<string>): BrowserPlusPage {
  const presentation = new ElectronPlusPresentation({
    mounted: () => { frame.attach() },
    unmounted: () => { frame.detach() },
  })
  const frame = new ElectronPlusWebViewImpl(options, bridge, workspace, presentation)
  return { frame, presentation }
}
