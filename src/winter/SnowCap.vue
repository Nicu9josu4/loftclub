<script setup>
import { winter } from './useWinter'
</script>

<!-- Wraps a button: in winter it wears a cap of snow that falls off on hover -->
<template>
  <span class="capped">
    <slot />
    <span v-if="winter" class="cap" aria-hidden="true">
      <svg viewBox="0 0 160 18" preserveAspectRatio="none">
        <path d="M6 13C10 6 20 5 28 5c8-4 18-4 26-1 9-4 20-4 29 0 9-3 19-3 27 1 8-3 17-2 23 1 9 0 17 2 21 7 1 3-4 3-7 1-3-2-6-1-8 2-2 3-7 3-9 0-2-2-6-3-9-1-4 2-8 1-11 0-4-1-7 0-9 2-3 2-7 2-9-1-3-2-8-2-11 0-4 1-8 0-11-1-4-1-7 1-9 3-3 2-7 1-9-1-3-3-7-3-10-1-4 2-8 1-11-1-4-1-8 0-11 1-3 1-6-1-4-5z" />
      </svg>
      <i v-for="n in 7" :key="n" :style="{ left: 8 + n * 11 + '%', '--d': (n * 37) % 90 + 'ms', '--x': ((n * 13) % 17) - 8 + 'px' }" />
    </span>
  </span>
</template>

<style scoped>
.capped { position: relative; display: inline-flex; }
.cap { position: absolute; left: 7%; right: 7%; top: -7px; height: 14px; z-index: 1; pointer-events: none; }
.cap svg { display: block; width: 100%; height: 100%; overflow: visible; transition: opacity 1.4s ease .5s; }
.cap path { fill: #fbfdff; stroke: rgb(120 140 160 / .45); stroke-width: .6; vector-effect: non-scaling-stroke; }
.cap i { position: absolute; top: 6px; width: 3px; height: 3px; border-radius: 50%; background: #eef4f9; opacity: 0; }
@media (hover: hover) {
  .capped:hover .cap svg { opacity: 0; transition: opacity .3s ease .25s; }
  :global(.is-snowing .capped:hover .cap svg) { animation: cap-shake .55s ease-in forwards; }
  :global(.is-snowing .capped:hover .cap i) { animation: cap-powder .8s ease-in calc(.18s + var(--d)); }
}
@keyframes cap-shake {
  20% { transform: translateX(-2px) rotate(-.8deg); }
  40% { transform: translateX(2px) rotate(.8deg); }
  55% { transform: translateY(0); }
  100% { transform: translateY(24px); }
}
@keyframes cap-powder {
  0% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: translate(var(--x), 46px); }
}
</style>
