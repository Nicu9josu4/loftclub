<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/i18n'
import { site } from '@/config/site'
import logo from '@/assets/images/logo.png'

const { t, locale, locales } = useI18n()
const scrolled = ref(false)
const open = ref(false)

const links = [
  { href: '#spaces', key: 'nav.spaces' },
  { href: '#gallery', key: 'nav.gallery' },
  ...(site.showPricing ? [{ href: '#pricing', key: 'nav.pricing' }] : []),
  { href: '#faq', key: 'nav.faq' },
  { href: '#about', key: 'nav.about' },
  { href: '#contact', key: 'nav.contact' }
]

const onScroll = () => { scrolled.value = window.scrollY > 24 }
onMounted(() => { onScroll(); window.addEventListener('scroll', onScroll, { passive: true }) })
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <header class="header" :class="{ 'is-scrolled': scrolled || open }">
    <div class="container header__inner">
      <RouterLink :to="{ path: '/', hash: '#top' }" class="brand" @click="open = false">
        <img :src="logo" alt="" width="36" height="36" />
        <span>{{ site.name }}</span>
      </RouterLink>

      <nav class="nav" :class="{ 'is-open': open }" aria-label="Main">
        <RouterLink v-for="l in links" :key="l.href" :to="{ path: '/', hash: l.href }" @click="open = false">{{ t(l.key) }}</RouterLink>
      </nav>

      <div class="header__actions">
        <div class="lang" role="group" :aria-label="t('lang.switch')">
          <button
            v-for="l in locales" :key="l"
            :class="{ active: locale === l }"
            :aria-pressed="locale === l"
            @click="locale = l"
          >{{ l }}</button>
        </div>
        <RouterLink :to="{ path: '/', hash: '#booking' }" class="btn btn--primary header__cta">{{ t('cta.book') }} →</RouterLink>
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
  background: rgb(22 23 26 / .78); backdrop-filter: blur(14px);
  border-bottom-color: var(--border);
}
.header__inner { height: 100%; display: flex; align-items: center; justify-content: space-between; gap: 24px; }
.brand { display: flex; align-items: center; gap: 10px; font-family: var(--font-serif); font-size: 1.4rem; }
.brand img { border-radius: 6px; }
.nav { display: flex; gap: 32px; font-size: 14px; color: var(--muted-foreground); }
.nav a:hover { color: var(--accent-text); }
.header__actions { display: flex; align-items: center; gap: 16px; }
.lang { display: flex; border: 1px solid var(--border); border-radius: 999px; padding: 3px; }
.lang button { padding: 4px 10px; border-radius: 999px; font-size: 11px; text-transform: uppercase; letter-spacing: .1em; color: var(--muted-foreground); }
.lang button.active { background: var(--gradient-accent); color: var(--on-accent); box-shadow: inset 0 1px 0 rgb(255 255 255 / .25); }
.header__cta { padding: 10px 20px; }
.burger { display: none; width: 40px; height: 40px; flex-direction: column; justify-content: center; gap: 6px; padding: 10px; }
.burger span { height: 1px; background: var(--foreground); }

@media (max-width: 960px) {
  .burger { display: flex; }
  .header__cta { display: none; }
  .nav {
    position: fixed; top: var(--header-h); left: 0; right: 0;
    flex-direction: column; gap: 0; background: var(--background); border-bottom: 1px solid var(--border);
    max-height: 0; overflow: hidden; transition: max-height .35s ease;
  }
  .nav.is-open { max-height: 420px; }
  .nav a { padding: 16px 24px; border-top: 1px solid var(--border); font-size: 16px; }
}
</style>
