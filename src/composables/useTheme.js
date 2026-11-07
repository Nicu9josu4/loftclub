import { ref, watch } from 'vue'

// Site theme: 'dark' (default) or 'light'. The choice is remembered per visitor.
// index.html applies the saved value before Vue loads, so there is no flash.
const STORAGE_KEY = 'loftclub.theme'
const META_COLORS = { dark: '#171717', light: '#f7f4ee' }

function initialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* storage unavailable */ }
  return 'dark'
}

const inBrowser = typeof window !== 'undefined'

// Build-time pre-render has no browser: it always renders the default (dark)
export const theme = ref(inBrowser ? initialTheme() : 'dark')

if (inBrowser) {
  watch(theme, (val) => {
    const root = document.documentElement
    if (val === 'light') root.dataset.theme = 'light'
    else delete root.dataset.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META_COLORS[val])
    try { localStorage.setItem(STORAGE_KEY, val) } catch { /* ignore */ }
  }, { immediate: true })
}

export function useTheme() {
  const toggle = () => { theme.value = theme.value === 'dark' ? 'light' : 'dark' }
  return { theme, toggle }
}
