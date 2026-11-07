<script setup>
import { useI18n } from '@/i18n'
import img from '@/assets/images/lounge-beanbags.jpg'

const { t } = useI18n()
</script>

<template>
  <!-- New: from Instagram — "Sală de cinema privată 🍿" and cinema-night events -->
  <section class="section section--alt">
    <div class="container cinema reveal">
      <div>
        <span class="eyebrow">{{ t('cinema.eyebrow') }}</span>
        <h2>{{ t('cinema.title') }}</h2>
        <p>{{ t('cinema.desc') }}</p>
        <RouterLink :to="{ path: '/', hash: '#booking' }" class="btn btn--primary">{{ t('cta.book') }} →</RouterLink>
      </div>
      <img :src="img" :alt="t('event.cinema')" loading="lazy" />
    </div>
  </section>
</template>

<style scoped>
.cinema { display: grid; grid-template-columns: 1.1fr .9fr; gap: clamp(32px, 6vw, 80px); align-items: center; }
.cinema h2 { font-size: clamp(2rem, 4.2vw, 3.3rem); margin: 16px 0; }
.cinema p { color: var(--muted-foreground); margin-bottom: 32px; max-width: 520px; }
.cinema img { border-radius: calc(var(--radius) * 3); aspect-ratio: 4 / 5; object-fit: cover; width: 100%; box-shadow: var(--shadow-luxe); }
@media (max-width: 800px) { .cinema { grid-template-columns: 1fr; } }
</style>
