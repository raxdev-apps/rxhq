import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import rxThemePlugin from './scripts/rx-theme-plugin.mjs';

/** Testna gradnja ene datoteke za artifact. */
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), rxThemePlugin()],
  build: {
    outDir: 'dist-artifact', assetsInlineLimit: 1e8, cssCodeSplit: false, copyPublicDir: false,
    rollupOptions: { output: { codeSplitting: false } },
  },
});
