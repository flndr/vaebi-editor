/// <reference types="vitest/config" />
import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { pwa } from './pwa.ts'

const SINGLE_FILE_DIR = 'dist-single'
const SINGLE_FILE_NAME = 'vaebi-editor.html'
// Name of the app for the manifest of the hosted build (also in src/lib/app-name.ts and index.html).
const APP_NAME = 'VAEBI-Editor'
const APP_SHORT_NAME = 'VAEBI'
const APP_DESCRIPTION = 'Editor für Verantwortungsmatrizen (V · A · E · B · I)'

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
// `vite build` (npm run build) produces the hosted build in dist/: installable as a web app (manifest,
// service worker, see pwa.ts) from any HTTPS host, also in a subdirectory (relative paths).
// `vite build --mode singlefile` (npm run build:single) produces one self-contained HTML file with
// all scripts, styles, fonts and the favicon inlined; it also works when opened via file://.
export default defineConfig(({ command, mode }) => {
  const singleFile = mode === 'singlefile'
  const build = process.env.VAEBI_BUILD ?? ''
  const builtAt = new Date().toISOString()
  return {
    base: command === 'build' ? './' : '/',
    // Build number of the release (set by the GitHub workflow) and build time, shown in the menu ⋯.
    define: {
      __APP_BUILD__: JSON.stringify(build),
      __APP_BUILD_DATE__: JSON.stringify(builtAt),
      __APP_PWA__: JSON.stringify(!singleFile),
    },
    plugins: [
      react(),
      tailwindcss(),
      inlineFavicon(),
      ...(singleFile
        ? [viteSingleFile(), renameSingleFile()]
        : [pwa({ name: APP_NAME, shortName: APP_SHORT_NAME, description: APP_DESCRIPTION, version: build || builtAt })]),
    ],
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
