import { defineConfig } from 'vitest/config';

// Backend: tests en test/ (el frontend tiene su propia config en web/)
export default defineConfig({
  test: { environment: 'node', include: ['test/**/*.test.js'] },
});
