<script setup>
import { reactive, ref } from 'vue'
import { call } from './api'
import { t } from './i18n'

// Sign in. "First setup" creates the tables + first admin (needs setup_token from private/config.php).
const emit = defineEmits(['login'])
const form = reactive({ username: '', password: '', token: '', name: '' })
const setup = ref(false)
const busy = ref(false)
const error = ref('')
const info = ref('')

async function submit() {
  busy.value = true
  error.value = ''
  info.value = ''
  try {
    if (setup.value) {
      await call('setup', { token: form.token, username: form.username, password: form.password, name: form.name })
      setup.value = false
      info.value = t('setup.done')
    } else {
      const r = await call('login', { username: form.username, password: form.password })
      emit('login', r.admin)
    }
  } catch (e) {
    error.value = e.code === 'rate' ? t('login.rate') : e.code === 'credentials' ? t('login.bad') : t('err.' + (e.code === 'validation' ? 'validation' : 'generic')) + (e.code ? ` (${e.code})` : '')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="a-card login" @submit.prevent="submit">
    <h1 class="a-h1">{{ setup ? t('setup.title') : t('login.title') }}</h1>
    <p v-if="setup" class="a-muted">{{ t('setup.text') }}</p>
    <label v-if="setup" class="field"><span>{{ t('setup.token') }}</span><input v-model="form.token" required autocomplete="off" /></label>
    <label class="field"><span>{{ t('login.user') }}</span><input v-model="form.username" required autocomplete="username" autocapitalize="none" /></label>
    <label v-if="setup" class="field"><span>{{ t('setup.name') }}</span><input v-model="form.name" /></label>
    <label class="field"><span>{{ t('login.pass') }}</span><input v-model="form.password" type="password" required :autocomplete="setup ? 'new-password' : 'current-password'" /></label>
    <p v-if="error" class="a-error" role="alert">{{ error }}</p>
    <p v-if="info" class="a-ok" role="status">{{ info }}</p>
    <button class="a-btn a-btn--primary" :disabled="busy">{{ setup ? t('setup.go') : t('login.go') }}</button>
    <button type="button" class="a-muted link" @click="setup = !setup">{{ setup ? t('login.title') : t('setup.link') }}</button>
  </form>
</template>

<style scoped>
.login { max-width: 420px; margin: 48px auto 0; display: grid; gap: 16px; }
.login .a-h1 { margin: 0; }
.link { justify-self: center; text-decoration: underline; }
</style>
