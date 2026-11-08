<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/i18n'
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
        <RouterLink :to="$lp('#booking')" class="btn btn--primary">{{ t('cta.book') }} →</RouterLink>
        <RouterLink :to="$lp('#spaces')" class="btn btn--ghost">▷ {{ t('cta.explore') }}</RouterLink>
      </div>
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
