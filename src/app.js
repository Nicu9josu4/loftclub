import { createApp as createClientApp, createSSRApp } from 'vue'
import App from './App.vue'
import { createAppRouter } from './router'
import { localePath } from './i18n'
import './assets/styles/main.css'

// Shared by the browser (entry-client.js) and the build-time pre-renderer (entry-server.js).
// `hydrate: true` reuses pre-rendered HTML instead of rebuilding the page.
export function createApp({ hydrate = false } = {}) {
  const app = hydrate ? createSSRApp(App) : createClientApp(App)
  const router = createAppRouter()
  app.use(router)
  // $lp('#booking') → link to a section of the home page in the current language
  app.config.globalProperties.$lp = localePath
  return { app, router }
}
