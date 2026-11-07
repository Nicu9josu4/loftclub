<script setup>
import { useI18n } from '@/i18n'

const { t } = useI18n()
// Packages from the Lovable source. Hidden by default — see site.showPricing.
const packages = [
  { id: 'soiree', features: 5 },
  { id: 'sig', features: 6, featured: true },
  { id: 'estate', features: 6 }
]
</script>

<template>
  <section id="pricing" class="section">
    <div class="container">
      <div class="section-head section-head--center reveal">
        <span class="eyebrow">{{ t('pricing.eyebrow') }}</span>
        <h2>{{ t('pricing.title.1') }}<br /><em>{{ t('pricing.title.2') }}</em></h2>
      </div>
      <div class="plans">
        <article v-for="p in packages" :key="p.id" class="plan card" :class="{ featured: p.featured }">
          <span v-if="p.featured" class="badge">{{ t('pricing.most') }}</span>
          <h3>{{ t(`pkg.${p.id}.name`) }}</h3>
          <small>{{ t(`pkg.${p.id}.unit`) }}</small>
          <strong class="text-metal">{{ t(`pkg.${p.id}.f1`) }}</strong>
          <ul>
            <li v-for="n in p.features - 1" :key="n">{{ t(`pkg.${p.id}.f${n + 1}`) }}</li>
          </ul>
          <RouterLink :to="{ path: '/', hash: '#booking' }" class="btn" :class="p.featured ? 'btn--primary' : 'btn--ghost'">
            {{ t('pricing.request') }}
          </RouterLink>
        </article>
      </div>
      <p class="note">{{ t('pricing.extra') }}: <b>{{ t('pricing.extra.price') }}</b> — {{ t('pricing.extra.note') }}</p>
    </div>
  </section>
</template>

<style scoped>
.plans { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
.plan { position: relative; padding: 36px 28px; display: flex; flex-direction: column; gap: 12px; }
.plan.featured { border-color: var(--accent-text); box-shadow: var(--shadow-luxe); }
.badge { position: absolute; top: -12px; left: 28px; background: var(--gradient-accent); color: var(--on-accent); box-shadow: inset 0 1px 0 rgb(255 255 255 / .25); font-size: 10px; letter-spacing: .2em; text-transform: uppercase; padding: 4px 12px; border-radius: 999px; }
.plan h3 { font-size: 1.6rem; }
.plan small { color: var(--muted-foreground); letter-spacing: .1em; }
.plan strong { font-family: var(--font-display); font-size: 2.2rem; font-weight: 400; color: var(--accent-text); }
.plan ul { list-style: none; display: grid; gap: 8px; color: var(--muted-foreground); flex: 1; margin-bottom: 12px; }
.plan li::before { content: "— "; color: var(--accent-text); }
.note { text-align: center; color: var(--muted-foreground); margin-top: 32px; }
@media (max-width: 900px) { .plans { grid-template-columns: 1fr; } }
</style>
