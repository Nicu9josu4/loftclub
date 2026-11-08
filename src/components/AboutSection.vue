<script setup>
import { useI18n } from '@/i18n'
import img from '@/assets/images/venue/photo-wall-balloons.jpg'

const { t } = useI18n()
const stats = [
  { v: '150', k: 'about.years' },
  { v: '500+', k: 'about.events' },
  { v: '2', k: 'about.team' }
]
</script>

<template>
  <section id="about" class="section">
    <div class="container about">
      <img :src="img" :alt="t('photo.about')" loading="lazy" class="reveal" />
      <div class="reveal">
        <span class="eyebrow">{{ t('about.eyebrow') }}</span>
        <h2>{{ t('about.title') }}</h2>
        <p>{{ t('about.desc') }}</p>
        <dl>
          <div v-for="s in stats" :key="s.k"><dd class="text-metal">{{ s.v }}</dd><dt>{{ t(s.k) }}</dt></div>
        </dl>
        <RouterLink :to="$lp('#contact')" class="btn btn--ghost">{{ t('about.meet') }} →</RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.about { display: grid; grid-template-columns: .9fr 1.1fr; gap: clamp(32px, 6vw, 88px); align-items: center; }
.about img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: calc(var(--radius) * 3); }
.about h2 { font-size: clamp(2.3rem, 4.4vw, 3.5rem); margin: 16px 0 24px; }
.about p { color: var(--muted-foreground); font-size: 1.05rem; }
dl { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 32px 0; padding-top: 32px; border-top: 1px solid var(--border); }
dd { font-family: var(--font-display); font-size: 2.6rem; color: var(--accent-text); line-height: 1; }
dt { font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: var(--muted-foreground); margin-top: 6px; }
@media (max-width: 860px) { .about { grid-template-columns: 1fr; } }
</style>
