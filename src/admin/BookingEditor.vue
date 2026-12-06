<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { call } from './api'
import { t, tf } from './i18n'
import { fmtDate, fmtRange, money, hours, daysUntil, cap } from './format'
import { EVENT_TYPES, toMin, price } from '@/booking/rules'

// One booking: view + edit + approve/reject + deposit + receipt link.
// Without `id` it creates a new booking (mode "booking") or a block without client (mode "block").
const props = defineProps({ id: { type: Number, default: 0 }, mode: { type: String, default: 'booking' } })
const emit = defineEmits(['pending'])

const rules = ref(null)
const b = ref(null) // saved booking from the server
const f = reactive({
  package: props.mode === 'block' ? 'block' : 'evening',
  status: 'approved',
  starts_at: '', ends_at: '', cleaning: props.mode !== 'block',
  guests: 25, standing: false, event_type: 'birthday',
  client_name: '', client_phone: '', client_email: '', lang: 'ro',
  food: 'own', catering_guests: 0, preferences: '', admin_notes: '',
  discount: 0, price_manual: false, total: 0, advance: 500
})
const busy = ref(false)
const error = ref('')
const info = ref('')
const copied = ref(false)

const isNew = computed(() => !props.id)
const isBlock = computed(() => f.package === 'block')

function fill(x) {
  b.value = x
  Object.assign(f, {
    package: x.package, status: x.status, starts_at: x.starts_at, ends_at: x.ends_at,
    cleaning: x.busy_until > x.ends_at, guests: x.guests, standing: x.standing, event_type: x.event_type,
    client_name: x.client_name, client_phone: x.client_phone, client_email: x.client_email, lang: x.lang,
    food: x.food, catering_guests: x.catering_guests, preferences: x.preferences, admin_notes: x.admin_notes,
    discount: x.discount, price_manual: x.price_manual, total: x.total, advance: x.advance
  })
}

onMounted(async () => {
  try {
    const s = await call('settings')
    rules.value = s.rules
    if (props.id) {
      fill((await call('get', { id: props.id })).booking)
    } else {
      // new: next evening by default
      const d = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
      f.starts_at = `${d}T${s.rules.eveningStart}`
      f.ends_at = `${d}T${s.rules.eveningEnd}`
      f.advance = s.rules.prices.advance
    }
  } catch (e) {
    error.value = e.code === 'not_found' ? t('list.empty') : t('err.generic')
  }
})

// live price preview (the server recalculates on save)
const quote = computed(() => {
  if (!rules.value || !f.starts_at || !f.ends_at || isBlock.value) return null
  const s = toMin(f.starts_at)
  const e = toMin(f.ends_at)
  if (!(e > s)) return null
  const q = price(rules.value, f.package, s, e, f.guests)
  const total = f.price_manual ? Number(f.total) || 0 : Math.max(0, q.total - (Number(f.discount) || 0))
  return { ...q, total }
})
const rest = computed(() => quote.value ? Math.max(0, quote.value.total - (b.value?.advance_paid ? Number(f.advance) || 0 : 0)) : 0)

const locked = computed(() => b.value && rules.value && !isBlock.value && b.value.status !== 'pending'
  && daysUntil(b.value.starts_at) < rules.value.editLockDays && daysUntil(b.value.starts_at) >= 0)

const errorText = (e) => ({ taken: t('err.taken'), window: t('err.window'), email: t('err.email'), mail: t('err.mail'), validation: t('err.validation') }[e.code] || t('err.generic'))

async function save() {
  busy.value = true
  error.value = ''
  info.value = ''
  try {
    const r = await call('save', { id: props.id || 0, ...f })
    if (isNew.value) {
      location.hash = `#/b/${r.booking.id}`
    } else {
      fill(r.booking)
      info.value = t('b.saved')
    }
  } catch (e) {
    error.value = errorText(e)
  } finally {
    busy.value = false
  }
}

async function setStatus(status, confirmKey) {
  if (confirmKey && !confirm(t(confirmKey))) return
  busy.value = true
  error.value = ''
  try {
    const r = await call('status', { id: props.id, status })
    fill(r.booking)
    emit('pending', r.pending)
  } catch (e) {
    error.value = errorText(e)
  } finally {
    busy.value = false
  }
}

async function setAdvance(paid, method) {
  error.value = ''
  try {
    fill((await call('advance', { id: props.id, paid, method: method || b.value.advance_method || 'bank' })).booking)
  } catch (e) {
    error.value = errorText(e)
  }
}

async function remove() {
  if (!confirm(t('b.confirmDelete'))) return
  try {
    await call('delete', { id: props.id })
    location.hash = '#/'
  } catch (e) {
    error.value = errorText(e)
  }
}

const receiptUrl = computed(() => b.value ? `${location.origin}${import.meta.env.BASE_URL}bon/${b.value.code}` : '')
async function copyLink() {
  try {
    await navigator.clipboard.writeText(receiptUrl.value)
  } catch {
    prompt('', receiptUrl.value)
  }
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
}
async function sendMail() {
  error.value = ''
  info.value = ''
  try {
    await call('send_receipt', { id: props.id })
    info.value = t('b.mailSent')
  } catch (e) {
    error.value = errorText(e)
  }
}
</script>

<template>
  <a href="#/" class="a-muted back">← {{ t('b.back') }}</a>

  <h1 class="a-h1">
    <template v-if="b">
      {{ cap(fmtDate(b.starts_at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) }} · {{ fmtRange(b) }}
      <span class="a-st" :class="'a-st--' + b.status">{{ t('status.' + b.status) }}</span>
    </template>
    <template v-else-if="isNew">{{ mode === 'block' ? t('b.newBlock') : t('b.new') }}</template>
  </h1>

  <p v-if="error" class="a-error top" role="alert">{{ error }}</p>
  <p v-if="info" class="a-ok top" role="status">{{ info }}</p>

  <!-- decisions: approve / reject / deposit / receipt -->
  <div v-if="b && !isBlock" class="a-card">
    <div class="a-row">
      <template v-if="b.status === 'pending'">
        <button class="a-btn a-btn--ok" :disabled="busy" @click="setStatus('approved')">✓ {{ t('b.approve') }}</button>
        <button class="a-btn a-btn--danger" :disabled="busy" @click="setStatus('rejected', 'b.confirmReject')">✕ {{ t('b.reject') }}</button>
      </template>
      <button v-else-if="b.status === 'approved'" class="a-btn a-btn--danger" :disabled="busy" @click="setStatus('cancelled', 'b.confirmCancel')">{{ t('b.cancel') }}</button>
      <button v-else class="a-btn" :disabled="busy" @click="setStatus('pending')">{{ t('b.reopen') }}</button>
      <span class="a-muted push">{{ t('b.code') }} <strong>{{ b.code }}</strong> · {{ t('b.source.' + b.source) }} · {{ t('b.created') }} {{ fmtDate(b.created_at, { day: 'numeric', month: 'short' }) }} {{ b.created_at.slice(11) }}</span>
    </div>

    <div class="a-row sep">
      <label class="a-check"><input type="checkbox" :checked="b.advance_paid" @change="setAdvance($event.target.checked)" /> {{ t('adv.paid') }} ({{ money(b.advance) }})</label>
      <select v-if="b.advance_paid" class="mini" :value="b.advance_method" @change="setAdvance(true, $event.target.value)">
        <option v-for="m in ['bank', 'mia', 'card', 'cash']" :key="m" :value="m">{{ t('adv.' + m) }}</option>
      </select>
    </div>

    <div class="a-row sep">
      <span class="a-muted">{{ t('b.receipt') }}:</span>
      <button class="a-btn" type="button" @click="copyLink">{{ copied ? '✓ ' + t('b.copied') : t('b.copy') }}</button>
      <a class="a-btn" :href="receiptUrl" target="_blank" rel="noopener">{{ t('b.open') }} ↗</a>
      <button class="a-btn" type="button" :disabled="!b.client_email" @click="sendMail">✉ {{ t('b.sendMail') }}</button>
    </div>
  </div>

  <p v-if="locked" class="a-card warn">{{ tf('b.lock', { d: rules.editLockDays }) }}</p>

  <form v-if="rules && (b || isNew)" class="form" @submit.prevent="save">
    <div class="a-card">
      <h2>{{ t('b.when') }}</h2>
      <div class="a-grid">
        <label v-if="!isBlock" class="field"><span>{{ t('b.package') }}</span>
          <select v-model="f.package">
            <option v-for="p in ['day', 'evening', 'custom']" :key="p" :value="p">{{ t('pkg.' + p) }}</option>
          </select>
        </label>
        <label class="field"><span>{{ t('b.start') }}</span><input v-model="f.starts_at" type="datetime-local" :step="rules.stepMinutes * 60" required /></label>
        <label class="field"><span>{{ t('b.end') }}</span><input v-model="f.ends_at" type="datetime-local" :step="rules.stepMinutes * 60" required /></label>
        <label v-if="isNew && !isBlock" class="field"><span>{{ t('b.kind') }}</span>
          <select v-model="f.status">
            <option value="approved">{{ t('status.approved') }}</option>
            <option value="pending">{{ t('status.pending') }}</option>
          </select>
        </label>
      </div>
      <label class="a-check gap"><input v-model="f.cleaning" type="checkbox" /> {{ t('b.cleaning') }} ({{ hours(rules.cleaningMinutes) }})</label>
    </div>

    <div v-if="!isBlock" class="a-card">
      <h2>{{ t('b.client') }}</h2>
      <div class="a-grid">
        <label class="field"><span>{{ t('b.name') }}</span><input v-model="f.client_name" /></label>
        <label class="field"><span>{{ t('b.phone') }}</span><input v-model="f.client_phone" type="tel" /></label>
        <label class="field"><span>{{ t('b.email') }}</span><input v-model="f.client_email" type="email" /></label>
        <label class="field"><span>{{ t('b.lang') }}</span>
          <select v-model="f.lang"><option value="ro">Română</option><option value="ru">Русский</option><option value="en">English</option></select>
        </label>
        <label class="field"><span>{{ t('b.event') }}</span>
          <select v-model="f.event_type"><option v-for="e in EVENT_TYPES" :key="e" :value="e">{{ t('event.' + e) }}</option></select>
        </label>
        <label class="field"><span>{{ t('b.guests') }}</span><input v-model.number="f.guests" type="number" min="0" /></label>
        <label class="field"><span>{{ t('b.food') }}</span>
          <select v-model="f.food"><option v-for="x in ['own', 'catering', 'mixed']" :key="x" :value="x">{{ t('food.' + x) }}</option></select>
        </label>
        <label v-if="f.food !== 'own'" class="field"><span>{{ t('b.cateringGuests') }}</span><input v-model.number="f.catering_guests" type="number" min="0" /></label>
      </div>
      <label class="a-check gap"><input v-model="f.standing" type="checkbox" /> {{ t('b.standing') }}</label>
      <label class="field gap"><span>{{ t('b.preferences') }}</span><textarea v-model="f.preferences" rows="3" /></label>
    </div>

    <div class="a-card">
      <label class="field"><span>{{ t('b.notes') }}</span><textarea v-model="f.admin_notes" rows="3" /></label>
    </div>

    <div v-if="!isBlock && quote" class="a-card">
      <h2>{{ t('b.price') }}</h2>
      <div class="sum">
        <div v-if="quote.base"><span>{{ t('b.base') }} · {{ t('pkg.' + f.package) }}</span><span>{{ money(quote.base) }}</span></div>
        <div v-if="quote.extraMinutes"><span>{{ tf('b.extra', { h: hours(quote.extraMinutes) }) }}</span><span>{{ money(quote.extraPrice) }}</span></div>
        <div v-if="quote.extraGuests"><span>{{ t('b.extraGuests') }} ({{ quote.extraGuests }} × {{ money(rules.prices.extraGuest) }})</span><span>{{ money(quote.guestsPrice) }}</span></div>
      </div>
      <div class="a-grid gap">
        <label class="field"><span>{{ t('b.discount') }}</span><input v-model.number="f.discount" type="number" min="0" :disabled="f.price_manual" /></label>
        <label class="field"><span>{{ t('b.advance') }}</span><input v-model.number="f.advance" type="number" min="0" /></label>
        <label v-if="f.price_manual" class="field"><span>{{ t('b.total') }}</span><input v-model.number="f.total" type="number" min="0" /></label>
      </div>
      <label class="a-check gap"><input v-model="f.price_manual" type="checkbox" @change="f.total = quote.total" /> {{ t('b.manual') }}</label>
      <div class="sum tot">
        <div><span>{{ t('b.total') }}</span><strong>{{ money(quote.total) }}</strong></div>
        <div v-if="b?.advance_paid"><span>{{ t('b.rest') }}</span><span>{{ money(rest) }}</span></div>
      </div>
    </div>

    <div class="a-row actions">
      <button class="a-btn a-btn--primary" :disabled="busy">{{ t('b.save') }}</button>
      <button v-if="b && isBlock" type="button" class="a-btn a-btn--danger" @click="remove">{{ t('b.delete') }}</button>
      <a v-if="isNew && mode !== 'block'" href="#/block" class="a-muted">{{ t('b.newBlock') }} →</a>
      <a v-if="isNew && mode === 'block'" href="#/new" class="a-muted">{{ t('b.new') }} →</a>
    </div>
  </form>
</template>

<style scoped>
.back { display: inline-block; margin-top: 24px; }
.a-h1 { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; text-transform: none; }
.top { margin-bottom: 12px; }
.sep { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--border); }
.push { margin-left: auto; }
.mini { font: inherit; font-size: 13px; color: var(--foreground); background: var(--input); border: 1px solid var(--border); border-radius: var(--radius); padding: 6px 8px; }
.warn { margin: 16px 0 0; border-color: rgb(196 167 125 / .5); color: var(--accent-text); }
.form { margin-top: 16px; }
.gap { margin-top: 14px; }
.sum { display: grid; gap: 6px; font-size: 14px; }
.sum > div { display: flex; justify-content: space-between; gap: 12px; }
.sum.tot { margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 16px; }
.actions { margin-top: 20px; }
.field input:disabled { opacity: .5; }
</style>
