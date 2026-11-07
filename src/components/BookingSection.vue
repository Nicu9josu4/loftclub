<script setup>
import { onMounted, watch } from 'vue'
import { useI18n } from '@/i18n'
import { useTheme } from '@/composables/useTheme'
import { site } from '@/config/site'

const { t } = useI18n()
const { theme } = useTheme()
const calUi = () => ({
  theme: theme.value,
  layout: 'month_view',
  cssVarsPerTheme: { dark: { 'cal-brand': '#C4A77D' }, light: { 'cal-brand': '#171717' } }
})
const NS = 'loftclub-booking'

// Official Cal.com inline embed (same calendar as the Lovable version).
function loadCal() {
  /* eslint-disable */
  ;(function (C, A, L) {
    const p = (a, ar) => a.q.push(ar)
    const d = C.document
    C.Cal = C.Cal || function () {
      const cal = C.Cal; const ar = arguments
      if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement('script')).src = A; cal.loaded = true }
      if (ar[0] === L) {
        const api = function () { p(api, arguments) }
        const namespace = ar[1]; api.q = api.q || []
        if (typeof namespace === 'string') { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ['initNamespace', namespace]) } else p(cal, ar)
        return
      }
      p(cal, ar)
    }
  })(window, 'https://app.cal.com/embed/embed.js', 'init')
  /* eslint-enable */
  window.Cal('init', NS, { origin: 'https://app.cal.com' })
  window.Cal.ns[NS]('inline', {
    elementOrSelector: '#cal-inline',
    calLink: site.calLink,
    config: { layout: 'month_view', theme: theme.value }
  })
  window.Cal.ns[NS]('ui', calUi())
}

onMounted(loadCal)
// Follow the site's light/dark toggle
watch(theme, () => window.Cal?.ns?.[NS]?.('ui', calUi()))
</script>

<template>
  <section id="booking" class="section section--alt">
    <div class="container">
      <div class="section-head section-head--center reveal">
        <span class="eyebrow">{{ t('book.eyebrow') }}</span>
        <h2>{{ t('book.title') }}</h2>
        <p>{{ t('book.desc') }}</p>
      </div>

      <div class="cal card">
        <div class="cal__bar">
          <span>{{ t('book.availability') }}</span>
          <span class="live">● {{ t('book.live') }}</span>
        </div>
        <div id="cal-inline" class="cal__frame" />
      </div>

      <div class="vip card">
        <div>
          <span class="eyebrow">{{ t('vip.eyebrow') }}</span>
          <p>{{ t('vip.title') }}</p>
        </div>
        <div class="vip__actions">
          <a :href="site.phoneHref" class="btn btn--primary">☎ {{ site.phone }}</a>
          <RouterLink :to="{ path: '/', hash: '#contact' }" class="btn btn--ghost">{{ t('vip.request') }}</RouterLink>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cal { overflow: hidden; }
.cal__bar { display: flex; justify-content: space-between; padding: 16px 24px; border-bottom: 1px solid var(--border); font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: var(--muted-foreground); }
.live { color: var(--live); }
.cal__frame { width: 100%; min-height: 600px; max-height: 760px; overflow: auto; }
.vip { margin-top: 24px; padding: 32px; display: flex; gap: 24px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
.vip p { margin-top: 12px; max-width: 520px; font-family: var(--font-display); font-size: 1.25rem; font-weight: 300; line-height: 1.4; }
.vip__actions { display: flex; flex-wrap: wrap; gap: 12px; }
</style>
