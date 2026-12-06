<script setup>
import { computed, onMounted, ref } from 'vue'
import { call } from './api'
import { t, lang, langs, setLang } from './i18n'
import { useTheme } from '@/composables/useTheme'
import LoginView from './LoginView.vue'
import BookingList from './BookingList.vue'
import BookingEditor from './BookingEditor.vue'
import SettingsView from './SettingsView.vue'

// Admin panel shell: login check, top bar, and a tiny hash router
//   #/            bookings list         #/b/12     one booking
//   #/new         new booking           #/block    new block
//   #/settings    settings
const admin = ref(null)
const ready = ref(false)
const pending = ref(0)
const hash = ref(location.hash || '#/')
window.addEventListener('hashchange', () => { hash.value = location.hash || '#/' })
window.addEventListener('admin-logout', () => { admin.value = null })

const { theme, toggle } = useTheme()

const route = computed(() => {
  const h = hash.value.replace(/^#/, '')
  const m = h.match(/^\/b\/(\d+)/)
  if (m) return { name: 'booking', id: Number(m[1]) }
  if (h.startsWith('/new')) return { name: 'new' }
  if (h.startsWith('/block')) return { name: 'block' }
  if (h.startsWith('/settings')) return { name: 'settings' }
  return { name: 'list' }
})

onMounted(async () => {
  try {
    const r = await call('me')
    admin.value = r.admin
    if (!localStorage.getItem('loftclub.adminLang')) setLang(r.admin.lang)
  } catch { /* not logged in */ }
  ready.value = true
  document.documentElement.lang = lang.value
})

function onLogin(a) {
  admin.value = a
}

async function logout() {
  await call('logout').catch(() => {})
  admin.value = null
}

function changeLang(l) {
  setLang(l)
  if (admin.value) call('lang', { lang: l }).catch(() => {})
}
</script>

<template>
  <header class="a-top">
    <div class="a-top__in">
      <a class="a-brand" href="#/">Loft Club <small>{{ t('app.title') }}</small></a>
      <nav v-if="admin" class="a-nav">
        <a href="#/" :class="{ on: route.name === 'list' || route.name === 'booking' }">{{ t('nav.bookings') }} <span v-if="pending" class="a-badge">{{ pending }}</span></a>
        <a href="#/new" :class="{ on: route.name === 'new' || route.name === 'block' }">+ {{ t('nav.new') }}</a>
        <a href="#/settings" :class="{ on: route.name === 'settings' }">{{ t('nav.settings') }}</a>
        <a href="/" target="_blank" rel="noopener">{{ t('nav.site') }} ↗</a>
        <button type="button" @click="logout">{{ t('nav.logout') }}</button>
      </nav>
      <div class="a-langs">
        <button v-for="l in langs" :key="l" type="button" :class="{ on: l === lang }" @click="changeLang(l)">{{ l }}</button>
      </div>
      <button type="button" class="a-langs" :aria-label="theme === 'dark' ? 'Light' : 'Dark'" @click="toggle">{{ theme === 'dark' ? '☀' : '☾' }}</button>
    </div>
  </header>

  <main class="a-wrap">
    <template v-if="ready">
      <LoginView v-if="!admin" @login="onLogin" />
      <BookingList v-else-if="route.name === 'list'" @pending="pending = $event" />
      <BookingEditor v-else-if="route.name === 'booking'" :id="route.id" :key="'b' + route.id" @pending="pending = $event" />
      <BookingEditor v-else-if="route.name === 'new'" key="new" mode="booking" />
      <BookingEditor v-else-if="route.name === 'block'" key="block" mode="block" />
      <SettingsView v-else-if="route.name === 'settings'" />
    </template>
  </main>
</template>
