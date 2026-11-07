<script setup>
import { useI18n } from '@/i18n'

const { t } = useI18n()
const reviews = Array.from({ length: 9 }, (_, i) => i + 1)
</script>

<template>
  <section id="reviews" class="section section--alt">
    <div class="container">
      <div class="section-head section-head--center reveal">
        <span class="eyebrow">{{ t('reviews.wall.eyebrow') }}</span>
        <h2>{{ t('reviews.wall.title') }}</h2>
        <p>{{ t('reviews.wall.desc') }}</p>
      </div>
      <div class="wall">
        <figure v-for="n in reviews" :key="n" class="review card reveal">
          <div class="stars" aria-label="5/5">★★★★★</div>
          <blockquote>“{{ t(`reviews.${n}.q`) }}”</blockquote>
          <figcaption>
            <strong>{{ t(`reviews.${n}.name`) }}</strong>
            <span>{{ t(`reviews.${n}.role`) }}</span>
          </figcaption>
        </figure>
      </div>
    </div>
  </section>
</template>

<style scoped>
.wall { columns: 3 300px; column-gap: 20px; }
.review { break-inside: avoid; margin-bottom: 20px; padding: 28px; display: grid; gap: 16px; }
.stars { color: var(--accent-text); letter-spacing: 4px; font-size: 13px; }
blockquote { font-family: var(--font-display); font-size: 1.25rem; font-style: italic; line-height: 1.45; }
figcaption { display: grid; gap: 2px; }
figcaption span { font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: var(--muted-foreground); }
</style>
