/// <reference types="vitest/config" />
import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const SINGLE_FILE_DIR = 'dist-single'
const SINGLE_FILE_NAME = 'vaebi-editor.html'

/** Gives the single-file build a descriptive name instead of `index.html`. */
function renameSingleFile(): Plugin {
  return {
    name: 'rename-single-file',
    apply: 'build',
    closeBundle() {
      const from = path.resolve(SINGLE_FILE_DIR, 'index.html')
      if (fs.existsSync(from)) fs.renameSync(from, path.resolve(SINGLE_FILE_DIR, SINGLE_FILE_NAME))
    },
  }
}

const FAVICON = 'src/assets/app-icon.svg'

/** Puts the favicon into index.html as a data URI, so it also shows in the single file via file://. */
function inlineFavicon(): Plugin {
  return {
    name: 'inline-favicon',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const svg = fs.readFileSync(path.resolve(import.meta.dirname, FAVICON), 'utf8').replace(/\s+/g, ' ').trim()
        return html.replace(`href="/${FAVICON}"`, `href="data:image/svg+xml,${encodeURIComponent(svg)}"`)
      },
    },
  }
}

// https://vite.dev/config/
// `vite build --mode singlefile` (npm run build:single) produces one self-contained HTML file with
// all scripts, styles, fonts and the favicon inlined; it also works when opened via file://.
export default defineConfig(({ mode }) => {
  const singleFile = mode === 'singlefile'
  return {
    // Build number of the release (set by the GitHub workflow) and build time, shown in the menu ⋯.
    define: {
      __APP_BUILD__: JSON.stringify(process.env.VAEBI_BUILD ?? ''),
      __APP_BUILD_DATE__: JSON.stringify(new Date().toISOString()),
    },
    plugins: [react(), tailwindcss(), inlineFavicon(), ...(singleFile ? [viteSingleFile(), renameSingleFile()] : [])],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    build: {
      // Single bundle (incl. the 64 kB source data) for an offline desktop tool.
      chunkSizeWarningLimit: singleFile ? 1500 : 800,
      ...(singleFile && { outDir: SINGLE_FILE_DIR }),
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
    },
  }
})
