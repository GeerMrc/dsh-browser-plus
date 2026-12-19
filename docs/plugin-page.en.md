# dsh-browser-plus (Enhanced built-in browser)

> Takes over the official browser tab in the DSH desktop right sidebar: page translation, size modes, and a bookmark system work out of the box, with pages running in an isolated Electron carrier.

## What it does

- **Takeover browser**: replaces the official browser tab on install — address bar (invalid-input rejection), back/forward/reload, open-external, isolated agent tabs.
- **Page translation**: full-text and bilingual modes; google-free / bing-free / DeepL / DSH-model sources with auto reachability probing and rotation; one-click restore of the original.
- **Size modes**: free / mobile / pad plus custom sizes (UA follows), cycled by shortcut.
- **Bookmark system**: address-bar star save (right-click folder pick), bookmark bar, context-menu flyout, and a manager; three-line hover preview.

## Settings

Settings → Browser Plus: bookmark display preference, translation toggle/mode/target/source, and mobile/pad sizes — changes apply immediately. Reachability tuning (probe timeout/cache, concurrency) overrides via the `tuning` node in `cordis.patch.yml` and takes effect after a plugin reload.

## Off and compatibility

**The plugin switch is symmetric: enabled = takes over the official browser tab; disabled/uninstalled = the official browser tab returns as the patch layer is removed**. Compatible with DSH >= 0.3.0-rc.1 < 0.4.0 (0.3 line; desktop profile only). **Install by npm package name or the releases-page tarball.**

Issues and releases: https://github.com/GeerMrc/dsh-browser-plus
