import { toast } from 'sonner'

/**
 * Registers the service worker of a hosted build (see pwa.ts), so the app keeps working offline and
 * can be installed. Not for the single file (no worker there) and not on the dev server.
 */
export function registerServiceWorker() {
  if (!__APP_PWA__ || !import.meta.env.PROD) return
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((registration) => {
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing
          worker?.addEventListener('statechange', () => {
            // A new build is cached while an older one is running.
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              toast.info('Neue Version geladen', {
                description: 'Beim nächsten Öffnen ist sie aktiv.',
                duration: 10000,
                action: { label: 'Jetzt neu laden', onClick: () => location.reload() },
              })
            }
          })
        })
      })
      .catch(() => {
        // Without the worker the app still runs – just not offline.
      })
  })
}
