<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n, localePath, rememberLocale } from '@/i18n'
import { useTheme } from '@/composables/useTheme'
import { site } from '@/config/site'
import SnowCap from '@/winter/SnowCap.vue'
import BrandLogo from '@/components/BrandLogo.vue'

const { t, locale, locales } = useI18n()
const { theme, toggle } = useTheme()
const route = useRoute()
const scrolled = ref(false)
const open = ref(false)
const mounted = ref(false)
// Transparent over the hero photo (always dark text tokens); solid once scrolled or off the home page
const solid = computed(() => scrolled.value || open.value || !route.meta.home)
// Pre-rendered HTML always shows the dark-theme icon; the real one appears once the page is live
const isDark = computed(() => !mounted.value || theme.value === 'dark')
// Same section, other language (real links, so search engines find every version)
const langLink = (l) => localePath(route.meta.home ? route.hash : '', l)

const links = [
  { href: '#spaces', key: 'nav.spaces' },
  { href: '#gallery', key: 'nav.gallery' },
  ...(site.showPricing ? [{ href: '#pricing', key: 'nav.pricing' }] : []),
  { href: '#faq', key: 'nav.faq' },
  { href: '#about', key: 'nav.about' },
  { href: '#contact', key: 'nav.contact' }
]

const onScroll = () => { scrolled.value = window.scrollY > 24 }
onMounted(() => { mounted.value = true; onScroll(); window.addEventListener('scroll', onScroll, { passive: true }) })
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <header class="header" :class="{ 'is-scrolled': solid, 'on-dark': !solid }">
    <div class="container header__inner">
      <!-- Brand book: logomark on its own is an approved variant -->
      <RouterLink :to="$lp('#top')" class="brand" :aria-label="site.name" @click="open = false">
        <BrandLogo variant="mark" :height="40" />
      </RouterLink>

      <nav class="nav" :class="{ 'is-open': open }" aria-label="Main">
        <RouterLink v-for="l in links" :key="l.href" :to="$lp(l.href)" @click="open = false">{{ t(l.key) }}</RouterLink>
      </nav>

      <div class="header__actions">
        <nav class="lang" :aria-label="t('lang.switch')">
          <RouterLink
            v-for="l in locales" :key="l"
            :to="langLink(l)"
            :hreflang="l"
            :lang="l"
            :class="{ active: locale === l }"
            :aria-current="locale === l ? 'true' : undefined"
            @click="rememberLocale(l); open = false"
          >{{ l }}</RouterLink>
        </nav>
        <button
          class="theme-toggle"
          :aria-label="isDark ? t('theme.toLight') : t('theme.toDark')"
          :title="isDark ? t('theme.toLight') : t('theme.toDark')"
          @click="toggle"
        >
          <!-- sun (shown in dark mode) -->
          <svg v-if="isDark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
          <!-- moon (shown in light mode) -->
          <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
          </svg>
        </button>
        <SnowCap class="header__cta-wrap">
          <RouterLink :to="$lp('#booking')" class="btn btn--primary header__cta">{{ t('cta.book') }} →</RouterLink>
        </SnowCap>
        <button class="burger" :aria-expanded="open" aria-label="Open menu" @click="open = !open">
          <span /><span />
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: fixed; inset: 0 0 auto; z-index: 50; height: var(--header-h);
  transition: background .3s, border-color .3s, backdrop-filter .3s;
  border-bottom: 1px solid transparent;
}
.header.is-scrolled {
  background: var(--header-bg); backdrop-filter: blur(14px);
  border-bottom-color: var(--border);
}
.header__inner { height: 100%; display: flex; align-items: center; justify-content: space-between; gap: 24px; }
.brand { display: flex; align-items: center; color: var(--logo-color); transition: opacity .2s; }
.brand:hover { opacity: .85; }
.nav { display: flex; gap: 32px; font-size: 14px; color: var(--muted-foreground); }
.nav a:hover { color: var(--accent-text); }
.header__actions { display: flex; align-items: center; gap: 16px; }
.lang { display: flex; border: 1px solid var(--border); border-radius: 999px; padding: 3px; }
.lang a { padding: 4px 10px; border-radius: 999px; font-size: 11px; text-transform: uppercase; letter-spacing: .1em; color: var(--muted-foreground); }
.lang a.active { background: var(--gradient-accent); color: var(--on-accent); box-shadow: inset 0 1px 0 rgb(255 255 255 / .25); }
.theme-toggle {
  width: 36px; height: 36px; display: grid; place-items: center; border-radius: 999px;
  border: 1px solid var(--border); color: var(--muted-foreground);
  transition: color .2s, border-color .2s, transform .3s;
}
.theme-toggle:hover { color: var(--foreground); border-color: var(--accent-text); transform: rotate(15deg); }
.header__cta { padding: 10px 20px; }
.burger { display: none; width: 40px; height: 40px; flex-direction: column; justify-content: center; gap: 6px; padding: 10px; }
.burger span { height: 1px; background: var(--foreground); }

@media (max-width: 960px) {
  .burger { display: flex; }
  .header__cta-wrap { display: none; }
  .nav {
    position: fixed; top: var(--header-h); left: 0; right: 0;
    flex-direction: column; gap: 0; background: var(--background); border-bottom: 1px solid var(--border);
    max-height: 0; overflow: hidden; transition: max-height .35s ease;
  }
  .nav.is-open { max-height: 420px; }
  .nav a { padding: 16px 24px; border-top: 1px solid var(--border); font-size: 16px; }
}
</style>
