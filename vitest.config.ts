import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.spec.ts', 'tests/**/*.spec.tsx'],
    environment: 'happy-dom',
    environmentMatchGlobs: [
      // Manifest and pure-logic specs stay on Node; component and DOM specs use happy-dom.
      ['tests/manifest.spec.ts', 'node'],
      ['tests/browser/url.spec.ts', 'node'],
      ['tests/browser/store.spec.ts', 'node'],
      ['tests/browser/controller.spec.ts', 'node'],
      ['tests/browser/electron-frame.spec.ts', 'happy-dom'],
      ['tests/browser/styles.spec.ts', 'happy-dom'],
      ['tests/browser/electron-lifecycle.spec.ts', 'happy-dom'],
      ['tests/browser/workspace.spec.ts', 'node'],
      ['tests/translate-service.spec.ts', 'node'],
      ['tests/remote-descriptors.spec.ts', 'node'],
      ['tests/model-catalog.spec.ts', 'node'],
    ],
  },
})
