<script setup>
import { ref } from 'vue'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const items = [1, 2, 3, 4, 5]
const open = ref(1)
</script>

<template>
  <section id="faq" class="section section--alt">
    <div class="container faq">
      <div class="section-head reveal">
        <span class="eyebrow">{{ t('faq.eyebrow') }}</span>
        <h2>{{ t('faq.title') }}</h2>
        <p>{{ t('faq.desc') }}</p>
      </div>
      <div class="list">
        <div v-for="n in items" :key="n" class="item" :class="{ open: open === n }">
          <button :aria-expanded="open === n" @click="open = open === n ? 0 : n">
            <span>{{ t(`faq.q${n}`) }}</span>
            <span class="sign">{{ open === n ? '–' : '+' }}</span>
          </button>
          <div class="answer"><p>{{ t(`faq.a${n}`) }}</p></div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.faq { display: grid; grid-template-columns: .8fr 1.2fr; gap: clamp(32px, 6vw, 80px); }
.item { border-bottom: 1px solid var(--border); }
.item button { width: 100%; display: flex; justify-content: space-between; gap: 24px; padding: 24px 0; text-align: left; font-family: var(--font-display); font-size: 1.35rem; font-weight: 400; }
.sign { color: var(--accent-text); }
.answer { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .35s ease; }
.answer p { overflow: hidden; color: var(--muted-foreground); }
.item.open .answer { grid-template-rows: 1fr; }
.item.open .answer p { padding-bottom: 24px; }
@media (max-width: 860px) { .faq { grid-template-columns: 1fr; } }
</style>
