<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/i18n'
import loftImg from '@/assets/images/venue/loft-evening-table.jpg'
import panoImg from '@/assets/images/venue/panoramic-long-table.jpg'

const { t } = useI18n()
const spaces = [
  { id: 'loft', img: loftImg, area: 75, seated: 25, standing: 40 },
  { id: 'panoramic', img: panoImg, area: 75, seated: 20, standing: 30 }
]
const active = ref('loft')
const space = computed(() => spaces.find((s) => s.id === active.value))
</script>

<template>
  <section id="spaces" class="section">
    <div class="container">
      <div class="section-head reveal">
        <span class="eyebrow">{{ t('spaces.eyebrow') }}</span>
        <h2>{{ t('spaces.title.1') }}<br /><em>{{ t('spaces.title.2') }}</em></h2>
        <p>{{ t('spaces.desc') }}</p>
        <p>{{ t('spaces.desc2') }}</p>
      </div>

      <div class="tabs" role="tablist">
        <button
          v-for="s in spaces" :key="s.id" role="tab"
          :aria-selected="active === s.id" :class="{ active: active === s.id }"
          @click="active = s.id"
        >{{ t(`filter.${s.id}`) }}</button>
      </div>

      <Transition name="fade" mode="out-in">
        <div :key="space.id" class="space card">
          <img :src="space.img" :alt="t(`space.${space.id}.name`)" loading="lazy" />
          <div class="space__body">
            <span class="eyebrow">{{ t(`space.${space.id}.tagline`) }}</span>
            <h3>{{ t(`space.${space.id}.name`) }}</h3>
            <dl class="space__metrics">
              <div><dt>{{ t('spaces.floor') }}</dt><dd class="text-metal">{{ space.area }} m²</dd></div>
              <div><dt>{{ t('spaces.seated') }}</dt><dd class="text-metal">{{ space.seated }}</dd></div>
              <div><dt>{{ t('spaces.standing') }}</dt><dd class="text-metal">{{ space.standing }}</dd></div>
            </dl>
            <ul>
              <li v-for="n in 4" :key="n">{{ t(`space.${space.id}.f${n}`) }}</li>
            </ul>
            <RouterLink :to="$lp('#booking')" class="btn btn--primary">{{ t('cta.book') }} →</RouterLink>
          </div>
        </div>
      </Transition>
    </div>
  </section>
</template>

<style scoped>
.tabs { display: inline-flex; gap: 4px; padding: 4px; border: 1px solid var(--border); border-radius: 999px; margin-bottom: 32px; }
.tabs button { padding: 10px 22px; border-radius: 999px; font-size: 12px; letter-spacing: .2em; text-transform: uppercase; color: var(--muted-foreground); }
.tabs button.active { background: var(--gradient-accent); color: var(--on-accent); box-shadow: inset 0 1px 0 rgb(255 255 255 / .25); }
.space { display: grid; grid-template-columns: 1fr 1fr; overflow: hidden; box-shadow: var(--shadow-luxe); }
.space img { width: 100%; height: 100%; max-height: 640px; object-fit: cover; }
.space__body { padding: clamp(28px, 5vw, 56px); display: flex; flex-direction: column; gap: 20px; align-items: flex-start; }
.space h3 { font-size: clamp(2.2rem, 3.6vw, 3rem); }
.space__metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; width: 100%; padding-block: 20px; border-block: 1px solid var(--border); }
.space__metrics dt { font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: var(--muted-foreground); }
.space__metrics dd { font-family: var(--font-display); font-size: 2rem; color: var(--accent-text); }
.space ul { list-style: none; display: grid; gap: 10px; }
.space li { padding-left: 22px; position: relative; color: var(--muted-foreground); }
.space li::before { content: "◆"; position: absolute; left: 0; color: var(--terracotta); font-size: 10px; top: 5px; }
.fade-enter-active, .fade-leave-active { transition: opacity .3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
@media (max-width: 860px) {
  .space { grid-template-columns: 1fr; }
  .space img { max-height: 420px; }
}
</style>
