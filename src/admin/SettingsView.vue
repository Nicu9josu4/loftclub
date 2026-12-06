<script setup>
import { onMounted, reactive, ref } from 'vue'
import { call } from './api'
import { t } from './i18n'

// Schedule rules, prices, company details for the receipt, and password change
const rules = ref(null)
const company = reactive({ name: '', idno: '', address: '', bank: '', iban: '', mia: '', phone: '', email: '', note: '' })
const pw = reactive({ current: '', new: '' })
const msg = ref({})
const busy = ref(false)

const TIME_KEYS = ['dayOpen', 'dayLatestEnd', 'eveningStart', 'eveningEnd', 'latestEnd']
const NUM_KEYS = ['baseMinutes', 'cleaningMinutes', 'stepMinutes', 'maxDaysAhead', 'editLockDays', 'maxGuestsSeated', 'maxGuestsStanding']
const PRICE_KEYS = ['day', 'evening', 'extraHour', 'includedGuests', 'extraGuest', 'advance']
const COMPANY_KEYS = ['name', 'idno', 'address', 'bank', 'iban', 'mia', 'phone', 'email']

onMounted(async () => {
  const r = await call('settings')
  rules.value = r.rules
  Object.assign(company, r.company || {})
})

async function save(part) {
  busy.value = true
  msg.value = {}
  try {
    const r = await call('save_settings', part === 'company' ? { company } : { rules: rules.value })
    rules.value = r.rules
    Object.assign(company, r.company || {})
    msg.value = { [part]: ['ok', t('b.saved')] }
  } catch {
    msg.value = { [part]: ['err', t('err.generic')] }
  } finally {
    busy.value = false
  }
}

async function changePassword() {
  msg.value = {}
  try {
    await call('password', { current: pw.current, new: pw.new })
    pw.current = pw.new = ''
    msg.value = { pw: ['ok', t('s.changed')] }
  } catch (e) {
    msg.value = { pw: ['err', e.code === 'credentials' ? t('login.bad') : t('err.validation')] }
  }
}
</script>

<template>
  <h1 class="a-h1">{{ t('nav.settings') }}</h1>

  <template v-if="rules">
    <form class="a-card" @submit.prevent="save('rules')">
      <h2>{{ t('s.rules') }}</h2>
      <div class="a-grid">
        <label v-for="k in TIME_KEYS" :key="k" class="field"><span>{{ t('s.' + k) }}</span><input v-model="rules[k]" type="time" step="1800" required /></label>
        <label v-for="k in NUM_KEYS" :key="k" class="field"><span>{{ t('s.' + k) }}</span><input v-model.number="rules[k]" type="number" min="0" required /></label>
      </div>
      <h2 class="gap">{{ t('s.prices') }}</h2>
      <div class="a-grid">
        <label v-for="k in PRICE_KEYS" :key="k" class="field"><span>{{ t('s.p.' + k) }}</span><input v-model.number="rules.prices[k]" type="number" min="0" required /></label>
      </div>
      <div class="a-row gap">
        <button class="a-btn a-btn--primary" :disabled="busy">{{ t('b.save') }}</button>
        <span v-if="msg.rules" :class="msg.rules[0] === 'ok' ? 'a-ok' : 'a-error'">{{ msg.rules[1] }}</span>
      </div>
    </form>

    <form class="a-card" @submit.prevent="save('company')">
      <h2>{{ t('s.company') }}</h2>
      <div class="a-grid">
        <label v-for="k in COMPANY_KEYS" :key="k" class="field"><span>{{ t('s.c.' + k) }}</span><input v-model="company[k]" /></label>
      </div>
      <label class="field gap"><span>{{ t('s.c.note') }}</span><textarea v-model="company.note" rows="3" /></label>
      <div class="a-row gap">
        <button class="a-btn a-btn--primary" :disabled="busy">{{ t('b.save') }}</button>
        <span v-if="msg.company" :class="msg.company[0] === 'ok' ? 'a-ok' : 'a-error'">{{ msg.company[1] }}</span>
      </div>
    </form>

    <form class="a-card" @submit.prevent="changePassword">
      <h2>{{ t('s.password') }}</h2>
      <div class="a-grid">
        <label class="field"><span>{{ t('s.current') }}</span><input v-model="pw.current" type="password" autocomplete="current-password" required /></label>
        <label class="field"><span>{{ t('s.new') }}</span><input v-model="pw.new" type="password" autocomplete="new-password" minlength="10" required /></label>
      </div>
      <div class="a-row gap">
        <button class="a-btn a-btn--primary">{{ t('b.save') }}</button>
        <span v-if="msg.pw" :class="msg.pw[0] === 'ok' ? 'a-ok' : 'a-error'">{{ msg.pw[1] }}</span>
      </div>
    </form>
  </template>
</template>

<style scoped>
.gap { margin-top: 18px; }
</style>
