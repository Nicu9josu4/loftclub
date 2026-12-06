<script setup>
import { reactive, ref } from 'vue'
import { call } from './api'
import { t } from './i18n'

// Sign in. Admin accounts are created in phpMyAdmin with the SQL from `npm run admin-sql`.
const emit = defineEmits(['login'])
const form = reactive({ username: '', password: '' })
const busy = ref(false)
const error = ref('')

async function submit() {
  busy.value = true
  error.value = ''
  try {
    const r = await call('login', { username: form.username, password: form.password })
    emit('login', r.admin)
  } catch (e) {
    error.value = e.code === 'rate' ? t('login.rate') : e.code === 'credentials' ? t('login.bad') : t('err.' + (e.code === 'validation' ? 'validation' : 'generic')) + (e.code ? ` (${e.code})` : '')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="a-card login" @submit.prevent="submit">
    <h1 class="a-h1">{{ t('login.title') }}</h1>
    <label class="field"><span>{{ t('login.user') }}</span><input v-model="form.username" required autocomplete="username" autocapitalize="none" /></label>
    <label class="field"><span>{{ t('login.pass') }}</span><input v-model="form.password" type="password" required autocomplete="current-password" /></label>
    <p v-if="error" class="a-error" role="alert">{{ error }}</p>
    <button class="a-btn a-btn--primary" :disabled="busy">{{ t('login.go') }}</button>
  </form>
</template>

<style scoped>
.login { max-width: 420px; margin: 48px auto 0; display: grid; gap: 16px; }
.login .a-h1 { margin: 0; }
</style>
