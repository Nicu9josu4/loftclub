<script setup>
// Loft Club logo from the brand book. Rendered as a CSS mask so a single asset
// takes any brand color: it uses `currentColor` (set `color` on the parent or via --logo-color).
// Variants (brand book p.5): "mark" = LC monogram, "full" = monogram + "Loft Club" logotype.
// Do not stretch or rebuild the lockup — size it by height only.
import { computed } from 'vue'
import markUrl from '@/assets/images/brand/logo-mark.png'
import fullUrl from '@/assets/images/brand/logo-full.png'

const props = defineProps({
  variant: { type: String, default: 'mark' }, // 'mark' | 'full'
  height: { type: [Number, String], default: 40 }
})

const ratio = computed(() => (props.variant === 'full' ? 511 / 652 : 505 / 498))
const h = computed(() => (typeof props.height === 'number' ? `${props.height}px` : props.height))
const style = computed(() => ({
  '--logo-src': `url(${props.variant === 'full' ? fullUrl : markUrl})`,
  height: h.value,
  width: `calc(${h.value} * ${ratio.value})`
}))
</script>

<template>
  <span class="brand-logo" role="img" aria-label="Loft Club" :style="style" />
</template>

<style scoped>
.brand-logo {
  display: inline-block;
  flex: none;
  background-color: var(--logo-color, currentColor);
  -webkit-mask: var(--logo-src) center / contain no-repeat;
  mask: var(--logo-src) center / contain no-repeat;
}
</style>
