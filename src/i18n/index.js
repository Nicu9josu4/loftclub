import { ref, watch } from 'vue'
import en from './locales/en.json'
import ro from './locales/ro.json'

// Lightweight i18n: flat keys ("hero.title.1") exactly like the Lovable version.
// To add Russian: create locales/ru.json and add it here.
const messages = { ro, en }
export const locales = Object.keys(messages)

const STORAGE_KEY = 'loftclub.lang'

function initialLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && messages[saved]) return saved
  } catch { /* storage unavailable */ }
  const nav = (navigator.language || 'ro').slice(0, 2)
  return messages[nav] ? nav : 'ro'
}

export const locale = ref(initialLocale())

watch(locale, (val) => {
  document.documentElement.lang = val
  try { localStorage.setItem(STORAGE_KEY, val) } catch { /* ignore */ }
}, { immediate: true })

export function t(key) {
  return messages[locale.value]?.[key] ?? messages.ro[key] ?? key
}

export function useI18n() {
  return { t, locale, locales }
}
