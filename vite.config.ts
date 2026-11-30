/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base — префикс адреса на GitHub Pages: https://<user>.github.io/so002-academy/
export default defineConfig({
  base: '/so002-academy/',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  },
});
