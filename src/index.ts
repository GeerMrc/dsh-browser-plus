// Host half entry, loaded from the Loader row's package main (lib/index.js).
// P0 keeps this a no-op stub mirroring the official browser plugin's host half;
// the translation service (TypertRemoteService) lands in P3 (ADR-006).
export function apply(): void {}
