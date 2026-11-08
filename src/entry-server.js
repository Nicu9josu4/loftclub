// Build-time renderer used by scripts/prerender.mjs (never shipped to the browser).
import { renderToString } from 'vue/server-renderer'
import { createApp } from './app'

export async function render(url) {
  const { app, router } = createApp({ hydrate: true })
  await router.push(url)
  await router.isReady()
  return renderToString(app)
}

export { messages, locales, homePaths, defaultLocale } from './i18n'
export { site } from './config/site'
export { buildSchema } from './seo/schema'
export { seoMedia } from './seo/media'
