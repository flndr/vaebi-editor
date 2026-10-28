/** Release build number ("12"), empty outside the release workflow; see vite.config.ts. */
declare const __APP_BUILD__: string
/** Time of the build (ISO 8601). */
declare const __APP_BUILD_DATE__: string
/** Hosted build with manifest and service worker (false for the single file); see vite.config.ts. */
declare const __APP_PWA__: boolean
