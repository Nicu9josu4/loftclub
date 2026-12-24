import { createRouter, createWebHistory, createMemoryHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import NotFoundView from '@/views/NotFoundView.vue'
import { locale, langFromPath } from '@/i18n'

// One URL per language (see src/i18n). The build pre-renders each of these to
// static HTML (scripts/prerender.mjs), so search engines see real content.
export const routes = [
  { path: '/', name: 'home-ro', component: HomeView, meta: { home: true, lang: 'ro' } },
  { path: '/ru/', name: 'home-ru', component: HomeView, meta: { home: true, lang: 'ru' } },
  { path: '/en/', name: 'home-en', component: HomeView, meta: { home: true, lang: 'en' } },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView }
]

export function createAppRouter() {
  const router = createRouter({
    history: import.meta.env.SSR
      ? createMemoryHistory(import.meta.env.BASE_URL)
      : createWebHistory(import.meta.env.BASE_URL),
    routes,
    scrollBehavior(to, from, saved) {
      if (saved) return saved
      // Opening a shared link (/#rules) jumps straight there: a smooth scroll would miss the
      // section when content above it (the calendar) is still loading
      if (to.hash) return { el: to.hash, behavior: from.matched.length ? 'smooth' : 'instant', top: 80 }
      // Switching language on the home page keeps your place on the page
      if (to.meta.home && from.meta?.home) return false
      return { top: 0 }
    }
  })

  router.beforeEach((to) => {
    locale.value = to.meta.lang || langFromPath(to.path)
  })

  return router
}
