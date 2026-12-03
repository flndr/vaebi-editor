import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The landing page (landing/): a static page that presents the editor, built on its own into
// dist-landing/. It shares the app's styles, components and sample data through the `@` alias but
// none of the app's build (no service worker, no single file). Relative paths, so it works from
// any folder of a website.
export default defineConfig(({ command }) => ({
  root: path.resolve(import.meta.dirname, 'landing'),
  base: command === 'build' ? './' : '/',
  publicDir: false,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  // The page reads the screenshots (docs/) and the sample (beispiele/) from outside its root.
  server: { port: 5174, fs: { allow: [import.meta.dirname] } },
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist-landing'),
    emptyOutDir: true,
    // One bundle: the sample is parsed and checked with the app's own code (Zod, Radix controls).
    chunkSizeWarningLimit: 600,
  },
}))
