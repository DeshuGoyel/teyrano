import { defineConfig } from 'vitest/config';

// Unit tests cover the pure, decision-bearing parts of the console: URL
// resolution, the mock flag, and the prerender templates that decide what a search
// engine is allowed to read about a home. Rendering is covered by typecheck + build and
// by design_audit.py, not here. jsdom is used only because apiClient reads
// window.location and localStorage at module load.
export default defineConfig({
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: { url: 'https://app.teyrano.test' },
    },
    include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'],
  },
});
