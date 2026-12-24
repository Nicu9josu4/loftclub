import { ref, watch } from 'vue'
import { site } from '@/config/site'

// Winter decorations (snow, garland, frost…). The season dates are in src/config/site.js.
// Everything switches on in the browser only, so the pre-rendered HTML stays season-free.
const STORAGE_KEY = 'loftclub.snow'

export const winter = ref(false)  // the season is on: show the decorations
export const snowing = ref(false) // things move (the visitor can stop it)

// Surfaces that snow can land on; each has { el, land(x, radius) }
export const ledges = new Set()

function inSeason(now = new Date()) {
  // ?iarna=1 / ?iarna=0 in the address previews the site with or without winter
  const forced = new URLSearchParams(location.search).get('iarna')
  if (forced !== null) return forced !== '0'
  const { enabled, from, to } = site.winter
  if (!enabled) return false
  const day = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  // The season may run over New Year (12-01 → 02-29)
  return from <= to ? day >= from && day <= to : day >= from || day <= to
}

function savedChoice() {
  try { return localStorage.getItem(STORAGE_KEY) } catch { return null }
}

// Call once, after the page is mounted
export function startWinter() {
  if (!inSeason()) return
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData
  const saved = savedChoice()
  snowing.value = saved ? saved === 'on' : !calm

  const root = document.documentElement.classList
  root.add('is-winter')
  watch(snowing, (on) => root.toggle('is-snowing', on), { immediate: true })
  winter.value = true
}

export function toggleSnow() {
  snowing.value = !snowing.value
  try { localStorage.setItem(STORAGE_KEY, snowing.value ? 'on' : 'off') } catch { /* ignore */ }
}
