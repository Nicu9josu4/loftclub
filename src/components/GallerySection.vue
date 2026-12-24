<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/i18n'
import { winter } from '@/winter/useWinter'
import loftFeast from '@/assets/images/venue/loft-feast-table.jpg'
import sequinWall from '@/assets/images/venue/sequin-photo-wall.jpg'
import whiteLinen from '@/assets/images/venue/panoramic-white-linen.jpg'
import cake25 from '@/assets/images/venue/birthday-cake-25.jpg'
import cateringWindows from '@/assets/images/venue/panoramic-catering-windows.jpg'
import kidsCake from '@/assets/images/venue/kids-birthday-cake.jpg'
import loftSnacks from '@/assets/images/venue/loft-evening-snacks.jpg'
import canapes from '@/assets/images/venue/catering-canapes.jpg'
import grill from '@/assets/images/venue/catering-grill-platter.jpg'
import coffee from '@/assets/images/venue/loft-bar-coffee.jpg'
import panoVideo from '@/assets/videos/panoramic-table.mp4'
import panoPoster from '@/assets/images/venue/panoramic-table-poster.jpg'
import loftVideo from '@/assets/videos/loft-lights.mp4'
import loftPoster from '@/assets/images/venue/loft-lights-poster.jpg'

const { t } = useI18n()

// To add media: put the file in src/assets/images/venue (or src/assets/videos),
// import it above, add a row here and an alt text "photo.<id>" in each locale file.
const media = [
  { id: 'loftFeast', src: loftFeast, tags: ['loft', 'party'] },
  { id: 'panoVideo', src: panoPoster, video: panoVideo, tags: ['panoramic', 'day'] },
  { id: 'sequinWall', src: sequinWall, tags: ['loft', 'party'] },
  { id: 'whiteLinen', src: whiteLinen, tags: ['panoramic', 'day'] },
  { id: 'cake25', src: cake25, tags: ['party'] },
  { id: 'loftVideo', src: loftPoster, video: loftVideo, tags: ['loft', 'party'] },
  { id: 'cateringWindows', src: cateringWindows, tags: ['panoramic', 'day'] },
  { id: 'kidsCake', src: kidsCake, tags: ['party'] },
  { id: 'loftSnacks', src: loftSnacks, tags: ['loft'] },
  { id: 'canapes', src: canapes, tags: ['panoramic', 'day'] },
  { id: 'grill', src: grill, tags: ['day'] },
  { id: 'coffee', src: coffee, tags: ['loft'] }
]
const filters = ['all', 'loft', 'panoramic', 'party', 'day']
const filter = ref('all')
const shown = computed(() => filter.value === 'all' ? media : media.filter((m) => m.tags.includes(filter.value)))
const lightbox = ref(null) // the open media item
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
        <button
          v-for="m in shown" :key="m.id"
          class="tile" :class="{ 'tile--video': m.video }"
          :aria-label="m.video ? `${t('gallery.playVideo')}: ${t(`photo.${m.id}`)}` : t(`photo.${m.id}`)"
          @click="lightbox = m"
        >
          <img :src="m.src" :alt="t(`photo.${m.id}`)" loading="lazy" />
          <span v-if="m.video" class="tile__play" aria-hidden="true">▶</span>
          <span v-if="winter" class="frost" aria-hidden="true" />
        </button>
      </TransitionGroup>
    </div>

    <!-- lightbox only exists in the browser (not in the pre-rendered HTML) -->
    <Teleport v-if="mounted" to="body">
      <Transition name="grid">
        <div v-if="lightbox" class="lightbox" role="dialog" :aria-label="t(`photo.${lightbox.id}`)" @click="lightbox = null">
          <video
            v-if="lightbox.video"
            :src="lightbox.video" :poster="lightbox.src"
            autoplay muted loop playsinline controls
            @click.stop
          />
          <span v-else class="lightbox__photo">
            <img :src="lightbox.src" :alt="t(`photo.${lightbox.id}`)" />
            <span v-if="winter" class="frost frost--melt" aria-hidden="true" />
          </span>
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
.tile { position: relative; overflow: hidden; border-radius: calc(var(--radius) * 2); aspect-ratio: 3 / 4; padding: 0; }
.tile__play {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; padding-left: 4px;
  background: rgb(23 23 23 / .55); border: 1px solid rgb(196 167 125 / .8); color: #f7f4ee; font-size: 18px;
  backdrop-filter: blur(6px); transition: transform .3s ease, background .3s ease;
}
.tile--video:hover .tile__play { transform: translate(-50%, -50%) scale(1.08); background: rgb(196 167 125 / .85); color: #171717; }
.tile img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s ease; }
.tile:hover img { transform: scale(1.05); }
/* Winter: frosted corners that melt on hover and when a photo is opened */
.frost { position: absolute; inset: 0; pointer-events: none; background: var(--frost, none) center / 100% 100% no-repeat; transition: opacity .9s ease, transform 1.2s ease, filter .9s ease; }
@media (hover: hover) { .tile:hover .frost { opacity: 0; transform: scale(1.12); filter: blur(5px); } }
.lightbox__photo { position: relative; display: grid; overflow: hidden; border-radius: var(--radius); }
.frost--melt { animation: frost-melt 2.4s ease .3s both; }
@keyframes frost-melt { to { opacity: 0; transform: scale(1.18); filter: blur(7px); } }
@media (prefers-reduced-motion: reduce) { .frost { transform: none !important; } .frost--melt { animation-name: frost-fade; } }
@keyframes frost-fade { to { opacity: 0; } }
.grid-enter-active, .grid-leave-active { transition: opacity .3s; }
.grid-enter-from, .grid-leave-to { opacity: 0; }
.lightbox { position: fixed; inset: 0; z-index: 100; background: oklch(5% 0 0 / .92); display: grid; place-items: center; padding: 24px; cursor: zoom-out; color: #fff; }
.lightbox img, .lightbox video { max-height: 90vh; max-width: 100%; border-radius: var(--radius); }
.lightbox video { cursor: auto; background: #000; }
.lightbox__close { position: absolute; top: 20px; right: 24px; font-size: 24px; }
@media (max-width: 720px) { .grid { grid-template-columns: repeat(2, 1fr); gap: 10px; } }
</style>
