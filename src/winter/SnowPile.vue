<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { ledges } from './useWinter'

// Snow that gathers on the top edge of the element it is placed in
// (the parent needs position: relative). Flakes from snow.js land here.
const canvas = ref(null)
const STEP = 4, MAX = 13, HEIGHT = 24, BASE = 21
let heights = [], width = 0, observer, ledge

// Lower towards both ends, so the snow follows the rounded corners
const limit = (i) => MAX * Math.min(1, Math.sqrt(Math.max(0, Math.min(i, heights.length - 1 - i) - 2) / 12))

function resize() {
  const w = canvas.value.parentElement.clientWidth
  if (!w || w === width) return
  width = w
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.value.width = w * dpr
  canvas.value.height = HEIGHT * dpr
  canvas.value.getContext('2d').scale(dpr, dpr)
  // Starts with a thin uneven layer, as if it had been snowing for a while
  heights = new Array(Math.floor(w / STEP) + 1).fill(0)
  heights = heights.map((_, i) => Math.min(limit(i), 3.2 + Math.sin(i / 9) * 1.1 + Math.sin(i / 3.7 + 1) * 0.7))
  draw()
}

function land(x, radius) {
  const at = Math.round(x / STEP)
  for (let k = -6; k <= 6; k++) {
    const i = at + k
    if (heights[i] === undefined) continue
    heights[i] = Math.min(limit(i), heights[i] + radius * 0.42 * (1 - Math.abs(k) / 7))
  }
  draw()
}

function draw() {
  const ctx = canvas.value.getContext('2d')
  ctx.clearRect(0, 0, width, HEIGHT)
  ctx.beginPath()
  ctx.moveTo(8, BASE + 1)
  heights.forEach((h, i) => { if (i > 1 && i < heights.length - 2) ctx.lineTo(i * STEP, BASE - h) })
  ctx.lineTo(width - 8, BASE + 1)
  ctx.closePath()
  const fill = ctx.createLinearGradient(0, BASE - MAX, 0, BASE)
  fill.addColorStop(0, '#ffffff'); fill.addColorStop(1, '#d5dfe8')
  ctx.fillStyle = fill
  ctx.fill()
  // A faint cold outline keeps the snow visible on the light theme
  ctx.strokeStyle = 'rgb(120 140 160 / .35)'
  ctx.lineWidth = 0.75
  ctx.stroke()
}

onMounted(() => {
  resize()
  observer = new ResizeObserver(resize)
  observer.observe(canvas.value.parentElement)
  ledge = { el: canvas.value.parentElement, land }
  ledges.add(ledge)
})
onBeforeUnmount(() => { observer?.disconnect(); ledges.delete(ledge) })
</script>

<template>
  <canvas ref="canvas" class="pile" aria-hidden="true" />
</template>

<style scoped>
.pile { position: absolute; left: 0; top: -21px; width: 100%; height: 24px; pointer-events: none; }
</style>
