import { ref, watch } from 'vue'
import en from './locales/en.json'
import ro from './locales/ro.json'
import ru from './locales/ru.json'

// Lightweight i18n with flat keys ("hero.title.1").
// The language comes from the URL so search engines can index every version:
//   /     → Romanian (default)
//   /ru/  → Russian
//   /en/  → English
// Order here = order of the language buttons.
export const messages = { ro, ru, en }
export const locales = Object.keys(messages)
export const defaultLocale = 'ro'
export const homePaths = { ro: '/', ru: '/ru/', en: '/en/' }

const STORAGE_KEY = 'loftclub.lang'

export const locale = ref(defaultLocale)

export function langFromPath(path) {
  const m = path.match(/^\/(ru|en)(\/|$)/)
  return m ? m[1] : defaultLocale
}

// Browser only: keep <html lang> and the tab title in sync
if (typeof document !== 'undefined') {
  watch(locale, (val) => {
    document.documentElement.lang = val
    document.title = messages[val]['meta.title']
  }, { immediate: true })
}

export function t(key) {
  return messages[locale.value]?.[key] ?? messages[defaultLocale][key] ?? key
}

// Route location of the home page in a language, optionally with a #section
export function localePath(hash = '', lang = locale.value) {
  return { path: homePaths[lang], hash }
}

// Remember an explicit language choice (used to reopen the site in that language)
export function rememberLocale(lang) {
  try { localStorage.setItem(STORAGE_KEY, lang) } catch { /* storage unavailable */ }
}
export function savedLocale() {
  try {
    const s = localStorage.getItem(STORAGE_KEY)
    return messages[s] ? s : null
  } catch { return null }
}

export function useI18n() {
  return { t, locale, locales }
}
