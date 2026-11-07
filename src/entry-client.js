import { createApp } from './app'
import { savedLocale, homePaths, defaultLocale } from './i18n'

const base = import.meta.env.BASE_URL
const atRoot = location.pathname === base || location.pathname === `${base}index.html`
const saved = savedLocale()

// A returning visitor who picked Russian/English lands on that version.
// (Only after an explicit choice — search engines and new visitors always get /.)
if (atRoot && saved && saved !== defaultLocale) {
  location.replace(base + homePaths[saved].slice(1) + location.hash)
} else {
  const container = document.getElementById('app')
  // Production pages are pre-rendered → hydrate them; `npm run dev` starts empty → mount normally.
  const { app, router } = createApp({ hydrate: container.firstElementChild !== null })
  router.isReady().then(() => app.mount(container))
}
