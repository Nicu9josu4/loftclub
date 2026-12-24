<script setup>
import { defineAsyncComponent, onMounted } from 'vue'
import { winter, startWinter } from '@/winter/useWinter'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'

// Downloaded only in the winter season
const WinterLayer = defineAsyncComponent(() => import('@/winter/WinterLayer.vue'))
onMounted(startWinter)
</script>

<template>
  <SiteHeader />
  <main id="top">
    <RouterView />
  </main>
  <SiteFooter />
  <WinterLayer v-if="winter" />
</template>
