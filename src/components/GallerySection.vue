<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/i18n'
import loftParty from '@/assets/images/loft-party.jpg'
import panoDining from '@/assets/images/panoramic-dining.jpg'
import loftBlack from '@/assets/images/loft-black.jpg'
import beanbags from '@/assets/images/lounge-beanbags.jpg'
import panoDay from '@/assets/images/panoramic-day.jpg'
import loftMeeting from '@/assets/images/loft-meeting.jpg'

const { t } = useI18n()

// To add photos: drop a file in src/assets/images, import it and add a row here.
const photos = [
  { src: loftParty, tags: ['loft', 'party'] },
  { src: panoDining, tags: ['panoramic', 'day'] },
  { src: loftBlack, tags: ['loft'] },
  { src: beanbags, tags: ['loft', 'party'] },
  { src: panoDay, tags: ['panoramic', 'day'] },
  { src: loftMeeting, tags: ['loft', 'day'] }
]
const filters = ['all', 'loft', 'panoramic', 'party', 'day']
const filter = ref('all')
const shown = computed(() => filter.value === 'all' ? photos : photos.filter((p) => p.tags.includes(filter.value)))
const lightbox = ref(null)
const mounted = ref(false)
onMounted(() => { mounted.value = true })

const onKey = (e) => { if (e.key === 'Escape') lightbox.value = null }
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <section id="gallery" class="section">
    <div class="container">
      <div class="section-head reveal">
        <span class="eyebrow">{{ t('gallery.eyebrow') }}</span>
        <h2>{{ t('gallery.title') }}</h2>
      </div>

      <div class="filters">
        <button v-for="f in filters" :key="f" :class="{ active: filter === f }" @click="filter = f">
          {{ t(`filter.${f}`) }}
        </button>
      </div>

      <TransitionGroup name="grid" tag="div" class="grid">
        <button v-for="p in shown" :key="p.src" class="tile" @click="lightbox = p.src">
          <img :src="p.src" :alt="t(`filter.${p.tags[0]}`)" loading="lazy" />
        </button>
      </TransitionGroup>
    </div>

    <!-- lightbox only exists in the browser (not in the pre-rendered HTML) -->
    <Teleport v-if="mounted" to="body">
      <Transition name="grid">
        <div v-if="lightbox" class="lightbox" role="dialog" @click="lightbox = null">
          <img :src="lightbox" alt="" />
          <button class="lightbox__close" aria-label="Close">✕</button>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>

<style scoped>
.filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 32px; }
.filters button { padding: 8px 18px; border: 1px solid var(--border); border-radius: 999px; font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: var(--muted-foreground); }
.filters button:hover { border-color: var(--accent-text); color: var(--foreground); }
.filters button.active { background: var(--gradient-accent); border-color: transparent; color: var(--on-accent); box-shadow: inset 0 1px 0 rgb(255 255 255 / .25); }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.tile { overflow: hidden; border-radius: calc(var(--radius) * 2); aspect-ratio: 3 / 4; padding: 0; }
.tile img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s ease; }
.tile:hover img { transform: scale(1.05); }
.grid-enter-active, .grid-leave-active { transition: opacity .3s; }
.grid-enter-from, .grid-leave-to { opacity: 0; }
.lightbox { position: fixed; inset: 0; z-index: 100; background: oklch(5% 0 0 / .92); display: grid; place-items: center; padding: 24px; cursor: zoom-out; color: #fff; }
.lightbox img { max-height: 90vh; max-width: 100%; border-radius: var(--radius); }
.lightbox__close { position: absolute; top: 20px; right: 24px; font-size: 24px; }
@media (max-width: 720px) { .grid { grid-template-columns: repeat(2, 1fr); gap: 10px; } }
</style>
