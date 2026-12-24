<script setup>
import { useI18n } from '@/i18n'
import { site } from '@/config/site'
import { winter } from '@/winter/useWinter'
import SnowPile from '@/winter/SnowPile.vue'
import BookingCalendar from '@/components/BookingCalendar.vue'

const { t } = useI18n()
</script>

<template>
  <section id="booking" class="section section--alt">
    <div class="container">
      <div class="section-head section-head--center reveal">
        <span class="eyebrow">{{ t('book.eyebrow') }}</span>
        <h2>{{ t('book.title') }}</h2>
        <p>{{ t('book.desc') }}</p>
      </div>

      <!-- Own booking calendar (docs/BOOKING.md) — replaces the Cal.com embed -->
      <div class="ledge">
        <BookingCalendar />
        <SnowPile v-if="winter" />
      </div>

      <div class="vip card">
        <div>
          <span class="eyebrow">{{ t('vip.eyebrow') }}</span>
          <p>{{ t('vip.title') }}</p>
        </div>
        <div class="vip__actions">
          <a :href="site.phoneHref" class="btn btn--primary">☎ {{ site.phone }}</a>
          <RouterLink :to="$lp('#contact')" class="btn btn--ghost">{{ t('vip.request') }}</RouterLink>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ledge { position: relative; }
.vip { margin-top: 24px; padding: 32px; display: flex; gap: 24px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
.vip p { margin-top: 12px; max-width: 520px; font-family: var(--font-display); font-size: 1.5rem; font-weight: 400; line-height: 1.3; }
.vip__actions { display: flex; flex-wrap: wrap; gap: 12px; }
</style>
