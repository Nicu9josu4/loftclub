<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/i18n'
import { winter, snowing, toggleSnow } from '@/winter/useWinter'
import SnowCap from '@/winter/SnowCap.vue'
import heroImg from '@/assets/images/venue/panoramic-catering-table.jpg'
import videoWide from '@/assets/videos/loft-lights-wide.mp4'
import videoTall from '@/assets/videos/loft-lights.mp4'

const { t } = useI18n()

// The photo shows instantly (and is what search engines see). The Loft light
// video fades in on top once it can play — skipped for "reduce motion" and data-saver users.
const videoSrc = ref(null)
const videoReady = ref(false)
onMounted(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const saveData = navigator.connection?.saveData
  if (reduceMotion || saveData) return
  videoSrc.value = window.matchMedia('(min-aspect-ratio: 1/1)').matches ? videoWide : videoTall
})
const stats = [
  { value: '50+', key: 'stats.capacity' },
  { value: '150', key: 'stats.sqft' },
  { value: '2', key: 'stats.parking' },
  { valueKey: 'stats.catering.value', key: 'stats.catering' }
]
</script>

<template>
  <!-- on-dark: text over the photo stays light in both themes -->
  <section class="hero on-dark">
    <img class="hero__bg" :src="heroImg" :alt="t('photo.hero')" fetchpriority="high" />
    <video
      v-if="videoSrc"
      class="hero__bg hero__video"
      :class="{ 'is-ready': videoReady }"
      :src="videoSrc"
      autoplay muted loop playsinline
      preload="auto"
      aria-hidden="true"
      @canplay="videoReady = true"
    />
    <div class="hero__shade" />
    <div class="container hero__content">
      <span class="eyebrow">{{ t('hero.eyebrow') }}</span>
      <h1>
        {{ t('hero.title.1') }} <em>{{ t('hero.title.em') }}</em> {{ t('hero.title.2') }}
      </h1>
      <p>{{ t('hero.sub') }}</p>
      <div class="hero__cta">
        <SnowCap>
          <RouterLink :to="$lp('#booking')" class="btn btn--primary">{{ t('cta.book') }} →</RouterLink>
        </SnowCap>
        <RouterLink :to="$lp('#spaces')" class="btn btn--ghost">▷ {{ t('cta.explore') }}</RouterLink>
      </div>
    </div>
    <!-- seasonal message + switch for the snow (winter only) -->
    <div v-if="winter" class="container hero__winter">
      <RouterLink :to="$lp('#booking')" class="winter-note">{{ t('winter.note') }} →</RouterLink>
      <button type="button" class="winter-toggle" :aria-label="t(snowing ? 'winter.stop' : 'winter.start')" :title="t(snowing ? 'winter.stop' : 'winter.start')" @click="toggleSnow">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
          <path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.5 10.6 7 9.6l-.9-3.4M20.5 13.4l-3.5 1 .9 3.4M20.5 10.6 17 9.6l.9-3.4M3.5 13.4l3.5 1-.9 3.4" />
          <path v-if="!snowing" d="M3 3l18 18" stroke-width="2.2" />
        </svg>
      </button>
    </div>
  </section>

  <div class="stats">
    <div class="container stats__grid">
      <div v-for="s in stats" :key="s.key" class="stat">
        <strong class="text-metal">{{ s.value ?? t(s.valueKey) }}</strong>
        <span>{{ t(s.key) }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hero { position: relative; min-height: 100svh; display: flex; align-items: center; overflow: hidden; }
.hero__bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.hero__video { opacity: 0; transition: opacity 1.2s ease; }
.hero__video.is-ready { opacity: 1; }
.hero__shade {
  position: absolute; inset: 0;
  background: linear-gradient(90deg, rgb(23 23 23 / .92) 0%, rgb(23 23 23 / .6) 55%, rgb(23 23 23 / .3)),
              linear-gradient(0deg, var(--background), transparent 30%);
}
/* Light theme: no fade into the (light) page — keep the photo's edge crisp */
:global([data-theme="light"] .hero__shade) {
  background: linear-gradient(90deg, rgb(23 23 23 / .9) 0%, rgb(23 23 23 / .55) 55%, rgb(23 23 23 / .25));
}
.hero__content { position: relative; padding-top: calc(var(--header-h) + 48px); padding-bottom: 80px; max-width: var(--container); }
.hero h1 { font-size: clamp(2.9rem, 7vw, 6rem); max-width: 14ch; margin: 24px 0; }
.hero p { max-width: 520px; color: var(--muted-foreground); font-size: 1.05rem; }
.hero__cta { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 40px; }

/* Sits in the free space at the bottom of the hero, so nothing moves when it appears */
.hero__winter { position: absolute; left: 0; right: 0; bottom: 20px; display: flex; align-items: center; gap: 10px; }
.winter-note, .winter-toggle { border: 1px solid rgb(196 167 125 / .45); border-radius: 999px; background: rgb(23 23 23 / .55); backdrop-filter: blur(8px); transition: border-color .2s, color .2s; }
.winter-note { padding: 8px 16px; font-size: 13px; line-height: 1.4; }
.winter-toggle { flex: none; width: 36px; height: 36px; display: grid; place-items: center; color: var(--accent-text); }
.winter-note:hover, .winter-toggle:hover { border-color: var(--gold); color: var(--accent-text); }

.stats { border-block: 1px solid var(--border); }
.stats__grid { display: grid; grid-template-columns: repeat(4, 1fr); }
.stat { padding: 32px 16px; text-align: center; border-left: 1px solid var(--border); }
.stat:first-child { border-left: 0; }
.stat strong { display: block; font-family: var(--font-display); font-size: clamp(2.1rem, 3.8vw, 3rem); font-weight: 400; color: var(--accent-text); line-height: 1.1; }
.stat span { font-size: 11px; letter-spacing: .25em; text-transform: uppercase; color: var(--muted-foreground); }
@media (max-width: 720px) {
  .stats__grid { grid-template-columns: repeat(2, 1fr); }
  .stat:nth-child(3) { border-left: 0; }
  .stat:nth-child(n+3) { border-top: 1px solid var(--border); }
}
</style>
