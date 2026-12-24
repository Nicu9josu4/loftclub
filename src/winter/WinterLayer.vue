<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { snowing } from './useWinter'
import { startSnow } from './snow'
import { paintFrost } from './frost'

// Snow over the page background + golden garland under the header.
// Loaded only in the winter season (see App.vue).
const canvas = ref(null)
const width = ref(window.innerWidth)
let snow = null

const TOP = 1, SAG = 34, PER_ARC = 7
const arcs = computed(() => Math.max(3, Math.round(width.value / 180)))
const span = computed(() => width.value / arcs.value)
const wire = computed(() => Array.from({ length: arcs.value }, (_, i) =>
  `M${i * span.value} ${TOP}Q${(i + 0.5) * span.value} ${TOP + SAG * 2} ${(i + 1) * span.value} ${TOP}`).join(''))
// Three groups of bulbs that twinkle out of step
const groups = computed(() => {
  const out = [[], [], []]
  for (let i = 0; i < arcs.value; i++) {
    for (let k = 1; k < PER_ARC; k++) {
      const u = k / PER_ARC
      out[(i * 2 + k) % 3].push({ x: (i + u) * span.value, y: TOP + 4 * SAG * u * (1 - u) + 5 })
    }
  }
  return out
})

const onResize = () => { width.value = document.documentElement.clientWidth }
onMounted(() => {
  onResize()
  paintFrost()
  window.addEventListener('resize', onResize)
  watch(snowing, (on) => {
    snow?.stop()
    snow = on ? startSnow(canvas.value) : null
  }, { immediate: true })
})
onBeforeUnmount(() => { snow?.stop(); window.removeEventListener('resize', onResize) })
</script>

<template>
  <canvas ref="canvas" class="snow" aria-hidden="true" />
  <div class="garland" aria-hidden="true">
    <svg :width="width" height="60"><path :d="wire" class="garland__wire" /></svg>
    <svg v-for="(bulbs, g) in groups" :key="g" :width="width" height="60" class="garland__bulbs" :style="{ animationDelay: g * -1.1 + 's' }">
      <template v-for="(b, i) in bulbs" :key="i">
        <circle :cx="b.x" :cy="b.y" r="8" class="garland__glow" />
        <circle :cx="b.x" :cy="b.y" r="2.8" class="garland__bulb" />
      </template>
    </svg>
  </div>
</template>

<style scoped>
/* Above section backgrounds, below their content (see .is-winter in main.css) */
.snow { position: fixed; inset: 0; z-index: 1; width: 100%; height: 100%; pointer-events: none; }
.garland { position: fixed; top: var(--header-h); left: 0; right: 0; height: 60px; z-index: 49; pointer-events: none; overflow: hidden; }
.garland svg { position: absolute; top: 0; left: 0; }
.garland__wire { fill: none; stroke: #7d6a4c; stroke-width: 1; opacity: .75; }
.garland__glow { fill: #f4cf8a; opacity: .2; }
.garland__bulb { fill: #f4cf8a; }
.garland__bulbs { opacity: .85; }
:global(.is-snowing .garland__bulbs) { animation: garland-twinkle 3.3s ease-in-out infinite; }
:global([data-theme="light"] .garland__bulb) { fill: #dba544; }
:global([data-theme="light"] .garland__glow) { fill: #e5a93a; }
@keyframes garland-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
</style>
