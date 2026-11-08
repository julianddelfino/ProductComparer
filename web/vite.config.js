import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// En docker la API es el servicio "api"; en local, localhost:8081
const target = process.env.API_URL || 'http://localhost:8081';

export default defineConfig({
  plugins: [react()],
  // usePolling: en Docker sobre Windows los cambios de archivos no llegan como eventos al contenedor
  server: { port: 5174, strictPort: true, proxy: { '/api': target }, watch: { usePolling: true, interval: 300 } },
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
    css: false,
  },
});
