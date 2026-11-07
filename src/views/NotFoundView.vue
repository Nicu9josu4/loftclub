<script setup>
import { useI18n } from '@/i18n'
const { t } = useI18n()
</script>

<template>
  <section class="nf container">
    <span class="eyebrow">404</span>
    <h1>{{ t('notfound.title') }}</h1>
    <RouterLink :to="$lp()" class="btn btn--primary">{{ t('notfound.back') }}</RouterLink>
  </section>
</template>

<style scoped>
.nf { min-height: 80vh; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 24px; padding-top: var(--header-h); }
.nf h1 { font-size: clamp(2.5rem, 6vw, 4.5rem); }
</style>
