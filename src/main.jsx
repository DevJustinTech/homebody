import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/newsreader'
import '@fontsource-variable/karla'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// The app works without a service worker; this only makes an installed copy
// usable offline. Registration is production-only so the dev server never
// serves a stale cache.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const cacheLoadedAssets = () => {
    const worker = navigator.serviceWorker.controller
    if (!worker) return
    const urls = performance
      .getEntriesByType('resource')
      .map(entry => entry.name)
      .filter(name => name.startsWith(`${location.origin}/`))
    worker.postMessage({ type: 'cache-assets', urls })
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        // controllerchange fires when the first worker claims this page, which
        // is the moment the assets fetched before it existed can be cached.
        navigator.serviceWorker.addEventListener('controllerchange', cacheLoadedAssets, { once: true })
        cacheLoadedAssets()
      })
      .catch(() => {
        // Offline support is optional. The app still runs normally.
      })
  })
}
