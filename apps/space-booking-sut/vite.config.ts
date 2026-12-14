import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  root: path.resolve(__dirname, 'src/client'),
  plugins: [react()],
  build: {
    outDir: path.resolve(__dirname, 'dist/client'),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/health': 'http://localhost:4000',
      '/openapi.json': 'http://localhost:4000',
      '/docs': 'http://localhost:4000',
      '/testing': 'http://localhost:4000',
      '/auth': 'http://localhost:4000',
      '/vouchers': 'http://localhost:4000',
      '/wallet': 'http://localhost:4000',
      '/notifications': 'http://localhost:4000',
      '/images': 'http://localhost:4000',
    },
  },
});
