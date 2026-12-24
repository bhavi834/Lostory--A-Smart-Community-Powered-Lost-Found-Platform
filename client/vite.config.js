import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Lets a second local copy (e.g. a review preview) proxy to an API on another port.
const apiTarget = process.env.LOSTORY_API_URL ?? 'http://localhost:5000';

const useOriginRewrite = apiTarget.startsWith('https://');

const apiProxy = {
  '/api': {
    target: apiTarget,
    changeOrigin: useOriginRewrite,
  },
  '/uploads': {
    target: apiTarget,
    changeOrigin: useOriginRewrite,
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: apiProxy,
  },
  preview: {
    port: 4173,
    proxy: apiProxy,
  },
});
