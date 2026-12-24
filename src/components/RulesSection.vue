<script setup>
import { ref } from 'vue'
import { useI18n, homePaths } from '@/i18n'
import itemsImg from '@/assets/images/rules/personal-items.jpg'
import coatImg from '@/assets/images/rules/coat-rack.jpg'
import teddyImg from '@/assets/images/rules/teddy-bear.jpg'
import chairImg from '@/assets/images/rules/chair-bag.jpg'

// "Personal belongings" notice, from the Instagram carousel. Texts: rules.* in each locale file.
const { t, locale } = useI18n()
const cards = [
  { id: 'what', img: itemsImg },
  { id: 'why', img: coatImg, position: '20% 50%' },
  { id: 'kids', img: teddyImg, position: '50% 20%' }
]
const tips = [1, 2, 3, 4]
const copied = ref(false)

// Phones open the share sheet (Telegram, WhatsApp…); elsewhere the link is copied
async function share() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const url = `${location.origin}${base}${homePaths[locale.value]}#rules`
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Loft Club', text: t('rules.share.text'), url })
      return
    } catch (e) {
      if (e.name === 'AbortError') return // closed by the visitor
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2500)
  } catch {
    window.prompt(t('rules.share'), url)
  }
}
</script>

<template>
  <section id="rules" class="section">
    <div class="container">
      <div class="section-head reveal">
        <span class="eyebrow">{{ t('rules.eyebrow') }}</span>
        <h2>{{ t('rules.title.1') }} <em>{{ t('rules.title.em') }}</em> {{ t('rules.title.2') }}</h2>
      </div>

      <div class="cards reveal">
        <article v-for="c in cards" :key="c.id" class="rule card">
          <img :src="c.img" alt="" loading="lazy" :style="{ objectPosition: c.position }" />
          <div class="rule__body">
            <span class="label">{{ t(`rules.${c.id}.label`) }}</span>
            <h3>{{ t(`rules.${c.id}.title`) }}</h3>
            <p>{{ t(`rules.${c.id}.text`) }} <strong v-if="c.id !== 'why'">{{ t(`rules.${c.id}.strong`) }}</strong></p>
          </div>
        </article>
      </div>

      <div class="tips card reveal">
        <img :src="chairImg" alt="" loading="lazy" />
        <div class="tips__body">
          <span class="label">{{ t('rules.tips.label') }}</span>
          <h3>{{ t('rules.tips.title') }}</h3>
          <ol>
            <li v-for="n in tips" :key="n">
              <span class="num text-metal" aria-hidden="true">{{ n }}</span>
              <div><b>{{ t(`rules.tip${n}.title`) }}</b><span>{{ t(`rules.tip${n}.text`) }}</span></div>
            </li>
          </ol>
        </div>
      </div>

      <div class="closing reveal">
        <div>
          <p class="closing__title">{{ t('rules.closing') }}</p>
          <p class="closing__text">{{ t('rules.closing.text') }}</p>
        </div>
        <button type="button" class="btn btn--primary" @click="share">
          <span aria-live="polite">{{ copied ? t('rules.share.copied') : t('rules.share') }}</span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.section-head { max-width: 820px; }
.label { font-size: 11px; font-weight: 600; letter-spacing: .22em; text-transform: uppercase; color: var(--accent-text); }

.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
.rule { overflow: hidden; display: flex; flex-direction: column; }
.rule img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
.rule__body { padding: 28px; }
.rule h3 { font-size: 1.75rem; font-style: italic; line-height: 1.15; margin: 12px 0 14px; }
.rule p { color: var(--muted-foreground); }
.rule strong { color: var(--foreground); font-weight: 600; }

.tips { overflow: hidden; margin-top: 20px; display: grid; grid-template-columns: 1fr 1.15fr; }
.tips > img { width: 100%; height: 100%; min-height: 0; object-fit: cover; object-position: 55% 50%; }
.tips__body { padding: clamp(28px, 4vw, 52px); }
.tips h3 { font-size: clamp(2rem, 3.4vw, 2.7rem); font-style: italic; margin: 12px 0 16px; }
.tips ol { list-style: none; }
.tips li { display: grid; grid-template-columns: 44px 1fr; align-items: center; padding: 16px 0; border-top: 1px solid var(--border); }
.tips li:first-child { border-top: 0; }
.num { font-family: var(--font-display); font-size: 2.2rem; line-height: 1; }
.tips li b { display: block; font-weight: 600; }
.tips li div span { color: var(--muted-foreground); font-size: .95rem; }

.closing { margin-top: 44px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 24px; }
.closing__title { font-family: var(--font-display); font-size: clamp(1.6rem, 3vw, 2.2rem); font-style: italic; line-height: 1.2; }
.closing__text { color: var(--muted-foreground); margin-top: 8px; }

@media (max-width: 860px) {
  /* Swipeable, like the original carousel; the next card peeks in from the right */
  .cards {
    grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: min(82%, 360px); gap: 14px;
    margin-inline: -24px; padding-inline: 24px; scroll-padding-inline: 24px;
    overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none;
  }
  .cards::-webkit-scrollbar { display: none; }
  .rule { scroll-snap-align: start; }
  .rule__body { padding: 24px 22px; }
  .tips { grid-template-columns: 1fr; }
  .tips > img { height: auto; aspect-ratio: 16 / 10; }
  .closing .btn { width: 100%; }
}
</style>
