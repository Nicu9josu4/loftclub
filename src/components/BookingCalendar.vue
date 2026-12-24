<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from '@/i18n'
import { site } from '@/config/site'
import {
  EVENT_TYPES, toMin, fromMin, hmOf, dateOf, addDays, dayBounds, parseBusy,
  dayStarts, eveningStarts, endOptions, dayStatus, price, formatMoney, formatDate, formatHours, INTL_LOCALE
} from '@/booking/rules'

// Booking calendar: day → package and time → details → request sent.
// Talks to public/api/availability.php and public/api/booking.php.
const { t, locale } = useI18n()
const api = (path) => `${import.meta.env.BASE_URL}api/${path}`
const tf = (key, params = {}) => Object.entries(params).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), t(key))
const money = (n) => formatMoney(n, locale.value)

const rules = ref(null)
const busyRaw = ref([])
const nowMin = ref(0)
const loading = ref(true)
const loadError = ref(false)
const month = ref('') // "2027-01"

const step = ref('day') // day | time | details | done
const date = ref('')
const pkg = ref('')
const start = ref(0)
const endIdx = ref(0)
const sending = ref(false)
const submitError = ref('')
const fieldErrors = ref([])
const doneCode = ref('')
const panel = ref(null)

const form = reactive({
  name: '', phone: '', email: '', eventType: 'birthday', guests: 25, standing: false,
  food: 'own', cateringGuests: 0, preferences: '', website: ''
})

const busy = computed(() => parseBusy(busyRaw.value))
const today = computed(() => dateOf(nowMin.value))
const lastDate = computed(() => rules.value ? addDays(today.value, rules.value.maxDaysAhead) : '')

async function load(m) {
  loading.value = true
  loadError.value = false
  const from = `${m}-01`
  const to = dateOf(toMin(addDays(from, 32), '00:00')).slice(0, 7) + '-01'
  try {
    const res = await fetch(api(`availability.php?from=${from}&to=${to}`))
    const data = await res.json()
    if (!data.ok) throw new Error(data.error)
    rules.value = data.rules
    busyRaw.value = data.busy
    nowMin.value = toMin(data.now)
    month.value = m
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  // the server's clock decides "today"; until it answers, use the browser's date
  const d = new Date()
  load(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
})

// ---------------------------------------------------------------- month grid
const monthLabel = computed(() => month.value
  ? new Intl.DateTimeFormat(INTL_LOCALE[locale.value], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(toMin(`${month.value}-01`, '12:00') * 60000))
  : '')

const weekdays = computed(() => {
  const f = new Intl.DateTimeFormat(INTL_LOCALE[locale.value], { weekday: 'short', timeZone: 'UTC' })
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(Date.UTC(2024, 0, 1 + i)))) // 1 Jan 2024 = Monday
})

const days = computed(() => {
  if (!month.value || !rules.value) return []
  const first = `${month.value}-01`
  const lead = (new Date(toMin(first, '12:00') * 60000).getUTCDay() + 6) % 7
  const cells = Array.from({ length: lead }, () => null)
  for (let d = first; d.startsWith(month.value); d = addDays(d, 1)) {
    const st = dayStatus(rules.value, busy.value, d, nowMin.value, lastDate.value)
    cells.push({ date: d, n: Number(d.slice(8)), ...(st === 'off' ? { state: 'off' } : st) })
  }
  return cells
})

const canPrev = computed(() => month.value > today.value.slice(0, 7))
const canNext = computed(() => month.value && month.value < lastDate.value.slice(0, 7))
function shiftMonth(n) {
  const [y, m] = month.value.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  load(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`)
}

function pickDate(cell) {
  if (!cell || cell.state === 'off' || cell.state === 'full') return
  date.value = cell.date
  pkg.value = ''
  step.value = 'time'
  submitError.value = ''
  scrollToPanel()
}

function scrollToPanel() {
  nextTick(() => {
    if (window.matchMedia('(max-width: 900px)').matches) panel.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

// ---------------------------------------------------------------- packages and time
const selectedDay = computed(() => days.value.find((c) => c?.date === date.value))
const bounds = computed(() => rules.value && date.value ? dayBounds(rules.value, date.value) : null)
const starts = computed(() => {
  if (!rules.value || !date.value || !pkg.value) return []
  return pkg.value === 'day'
    ? dayStarts(rules.value, busy.value, date.value, nowMin.value)
    : eveningStarts(rules.value, busy.value, date.value, nowMin.value)
})
const ends = computed(() => start.value ? endOptions(rules.value, busy.value, date.value, pkg.value, start.value) : [])
const end = computed(() => ends.value[Math.min(endIdx.value, ends.value.length - 1)] || 0)

function choosePkg(p) {
  pkg.value = p
  const list = starts.value
  // evening: default to the normal 18:00 start (last option); day: first free time
  start.value = p === 'evening' ? list[list.length - 1] : list[0]
  endIdx.value = 0
}
watch(start, () => { endIdx.value = 0 })

const quote = computed(() => rules.value && pkg.value && start.value && end.value
  ? price(rules.value, pkg.value, start.value, end.value, form.guests)
  : null)

const timeLabel = (min) => {
  const s = hmOf(min)
  return dateOf(min) !== date.value ? `${s} (${t('bk.nextDay')})` : s
}

// Timeline of the chosen day, from opening time to the latest possible end
const timeline = computed(() => {
  if (!bounds.value) return null
  const a = bounds.value.open
  const z = bounds.value.latestEnd
  const pct = (m) => `${((Math.min(Math.max(m, a), z) - a) / (z - a)) * 100}%`
  const width = (s, e) => `calc(${pct(e)} - ${pct(s)})`
  const blocks = busy.value
    .filter((b) => b.start < z && b.busyUntil > a)
    .map((b) => ({ left: pct(b.start), width: width(b.start, b.busyUntil) }))
  const ticks = []
  for (let m = a; m <= z; m += 240) ticks.push({ left: pct(m), label: hmOf(m) })
  const mine = start.value && end.value ? { left: pct(start.value), width: width(start.value, end.value) } : null
  return { blocks, ticks, mine }
})

// ---------------------------------------------------------------- details and send
const maxGuests = computed(() => rules.value ? (form.standing ? rules.value.maxGuestsStanding : rules.value.maxGuestsSeated) : 40)
watch(() => form.food, (f) => { if (f === 'catering') form.cateringGuests = form.guests })

const err = (f) => fieldErrors.value.includes(f)

function toDetails() {
  step.value = 'details'
  scrollToPanel()
}

async function send() {
  fieldErrors.value = []
  submitError.value = ''
  const fe = []
  if (!form.name.trim()) fe.push('name')
  if (!/^[0-9+()\s-]{6,}$/.test(form.phone)) fe.push('phone')
  if (!/^\S+@\S+\.\S+$/.test(form.email)) fe.push('email')
  if (!(form.guests >= 1 && form.guests <= maxGuests.value)) fe.push('guests')
  if (fe.length) {
    fieldErrors.value = fe
    submitError.value = t('bk.err.validation')
    return
  }
  sending.value = true
  try {
    const res = await fetch(api('booking.php'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form, package: pkg.value, date: date.value,
        start: hmOf(start.value), end: hmOf(end.value), lang: locale.value
      })
    })
    const data = await res.json().catch(() => ({}))
    if (data.ok) {
      doneCode.value = data.code
      step.value = 'done'
      load(month.value)
    } else if (data.error === 'taken' || data.error === 'window') {
      submitError.value = t('bk.err.taken')
      await load(month.value)
      step.value = 'time'
      pkg.value = ''
    } else if (data.error === 'validation') {
      fieldErrors.value = data.fields || []
      submitError.value = t('bk.err.validation')
    } else if (data.error === 'rate') {
      submitError.value = tf('bk.err.rate', { phone: site.phone })
    } else {
      submitError.value = tf('bk.err.generic', { phone: site.phone })
    }
  } catch {
    submitError.value = tf('bk.err.generic', { phone: site.phone })
  } finally {
    sending.value = false
  }
}

function restart() {
  step.value = 'day'
  date.value = ''
  pkg.value = ''
  doneCode.value = ''
}

const receiptUrl = computed(() => `${import.meta.env.BASE_URL}bon/${doneCode.value}`)
const steps = ['day', 'time', 'details']
</script>

<template>
  <div class="bk card">
    <!-- progress: only shows the current step, not clickable -->
    <ol class="bk__steps" :aria-label="t('book.availability')">
      <li
        v-for="(s, i) in steps" :key="s" :class="{ on: step === s, done: steps.indexOf(step) > i || step === 'done' }"
        :aria-current="step === s ? 'step' : null"
      >
        <i>{{ steps.indexOf(step) > i || step === 'done' ? '✓' : i + 1 }}</i>{{ t('bk.step.' + s) }}
      </li>
    </ol>

    <div class="bk__body">
      <!-- calendar -->
      <div class="bk__cal">
        <div class="bk__month">
          <button type="button" class="bk__nav" :disabled="!canPrev || loading" :aria-label="t('bk.prevMonth')" @click="shiftMonth(-1)">‹</button>
          <strong>{{ monthLabel || '…' }}</strong>
          <button type="button" class="bk__nav" :disabled="!canNext || loading" :aria-label="t('bk.nextMonth')" @click="shiftMonth(1)">›</button>
        </div>
        <div class="bk__grid" :class="{ 'is-loading': loading }">
          <span v-for="w in weekdays" :key="w" class="bk__wd">{{ w }}</span>
          <template v-for="(c, i) in days" :key="i">
            <span v-if="!c" />
            <button
              v-else type="button" class="bk__day" :class="['is-' + c.state, { 'is-sel': c.date === date, 'is-today': c.date === today }]"
              :disabled="c.state === 'off' || c.state === 'full'"
              :aria-pressed="c.date === date"
              :aria-label="formatDate(c.date, locale) + (c.state === 'full' ? ' · ' + t('bk.legend.full') : '')"
              @click="pickDate(c)"
            >
              {{ c.n }}
              <i v-if="c.state === 'partial'" class="bk__dots"><b :class="{ x: !c.day }" /><b :class="{ x: !c.eve }" /></i>
            </button>
          </template>
        </div>
        <p v-if="loadError" class="bk__error">{{ tf('bk.err.load', { phone: site.phone }) }}</p>
        <ul class="bk__legend">
          <li><i class="lg lg--free" />{{ t('bk.legend.free') }}</li>
          <li><i class="lg lg--partial" />{{ t('bk.legend.partial') }}</li>
          <li><i class="lg lg--full" />{{ t('bk.legend.full') }}</li>
        </ul>
      </div>

      <!-- right panel -->
      <div ref="panel" class="bk__panel">
        <!-- 1. nothing chosen yet -->
        <div v-if="step === 'day'" class="bk__empty">
          <p>{{ loading ? t('bk.loading') : t('bk.pick') }}</p>
          <p v-if="rules" class="bk__muted">{{ t('bk.included') }}</p>
        </div>

        <!-- 2. package and time -->
        <div v-else-if="step === 'time'" class="bk__time">
          <h3 class="bk__date">{{ formatDate(date, locale) }}</h3>
          <div class="bk__pkgs">
            <button
              v-for="p in ['day', 'evening']" :key="p" type="button" class="bk__pkg"
              :class="{ on: pkg === p }"
              :disabled="p === 'day' ? !selectedDay?.day : !selectedDay?.eve"
              @click="choosePkg(p)"
            >
              <strong>{{ t('bk.pkg.' + p) }}</strong>
              <span class="bk__muted">{{ p === 'day' ? tf('bk.pkg.day.hours', { open: rules.dayOpen, end: rules.dayLatestEnd }) : `${rules.eveningStart}–${rules.eveningEnd}` }}</span>
              <span class="bk__price">{{ (p === 'day' ? selectedDay?.day : selectedDay?.eve) ? money(rules.prices[p]) : t('bk.pkg.taken') }}</span>
            </button>
          </div>

          <template v-if="pkg && start">
            <div class="bk__label">{{ t('bk.time.start') }}</div>
            <div class="bk__chips">
              <button v-for="s in starts" :key="s" type="button" class="chip" :class="{ on: s === start }" @click="start = s">{{ hmOf(s) }}</button>
            </div>

            <div class="bk__label">{{ t('bk.time.end') }} · <strong>{{ timeLabel(end) }}</strong></div>
            <input v-if="ends.length > 1" v-model.number="endIdx" class="bk__range" type="range" min="0" :max="ends.length - 1" step="1" :aria-label="t('bk.time.end')" />
            <p class="bk__muted">
              {{ quote?.extraMinutes ? tf('bk.time.extra', { h: formatHours(quote.extraMinutes, locale), price: money(quote.extraPrice) }) : tf('bk.time.extraRate', { price: money(rules.prices.extraHour) }) }}
            </p>

            <div v-if="timeline" class="bk__tl" aria-hidden="true">
              <div class="bk__track">
                <span v-for="(b, i) in timeline.blocks" :key="i" class="bk__busy" :style="{ left: b.left, width: b.width }">{{ t('bk.time.busy') }}</span>
                <span v-if="timeline.mine" class="bk__mine" :style="{ left: timeline.mine.left, width: timeline.mine.width }">{{ hmOf(start) }}–{{ hmOf(end) }}</span>
              </div>
              <div class="bk__ticks"><span v-for="k in timeline.ticks" :key="k.left" :style="{ left: k.left }">{{ k.label }}</span></div>
            </div>
          </template>

          <p v-if="submitError" class="bk__error">{{ submitError }}</p>
          <div class="bk__actions">
            <button type="button" class="btn btn--ghost" @click="step = 'day'">{{ t('bk.back') }}</button>
            <button type="button" class="btn btn--primary" :disabled="!pkg || !end" @click="toDetails">{{ t('bk.next') }} →</button>
          </div>
        </div>

        <!-- 3. details -->
        <form v-else-if="step === 'details'" class="bk__form" novalidate @submit.prevent="send">
          <p class="bk__date">{{ formatDate(date, locale) }} · {{ hmOf(start) }}–{{ timeLabel(end) }}</p>
          <label class="field" :class="{ bad: err('name') }"><span>{{ t('bk.f.name') }}</span><input v-model="form.name" required autocomplete="name" /></label>
          <div class="bk__two">
            <label class="field" :class="{ bad: err('phone') }"><span>{{ t('bk.f.phone') }}</span><input v-model="form.phone" required type="tel" autocomplete="tel" placeholder="+373" /></label>
            <label class="field" :class="{ bad: err('email') }"><span>{{ t('bk.f.email') }}</span><input v-model="form.email" required type="email" autocomplete="email" /></label>
          </div>
          <div class="bk__two">
            <label class="field"><span>{{ t('bk.f.event') }}</span>
              <select v-model="form.eventType"><option v-for="e in EVENT_TYPES" :key="e" :value="e">{{ t('bk.event.' + e) }}</option></select>
            </label>
            <label class="field" :class="{ bad: err('guests') }"><span>{{ t('bk.f.guests') }}</span>
              <input v-model.number="form.guests" type="number" min="1" :max="maxGuests" required />
            </label>
          </div>
          <label class="check"><input v-model="form.standing" type="checkbox" /> {{ tf('bk.f.standing', { max: rules.maxGuestsStanding }) }}</label>
          <div class="bk__two">
            <label class="field"><span>{{ t('bk.f.food') }}</span>
              <select v-model="form.food">
                <option value="own">{{ t('bk.f.food.own') }}</option>
                <option value="catering">{{ t('bk.f.food.catering') }}</option>
                <option value="mixed">{{ t('bk.f.food.mixed') }}</option>
              </select>
            </label>
            <label v-if="form.food === 'mixed'" class="field"><span>{{ t('bk.f.cateringGuests') }}</span>
              <input v-model.number="form.cateringGuests" type="number" min="0" :max="form.guests" />
            </label>
          </div>
          <label class="field"><span>{{ t('bk.f.preferences') }}</span>
            <textarea v-model="form.preferences" rows="3" :placeholder="t('bk.f.preferences.ph')" />
          </label>
          <input v-model="form.website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" />

          <div v-if="quote" class="bk__sum">
            <strong>{{ t('bk.sum.title') }}</strong>
            <div><span>{{ t('bk.pkg.' + pkg) }}</span><span>{{ money(quote.base) }}</span></div>
            <div v-if="quote.extraMinutes"><span>{{ tf('bk.sum.extra', { h: formatHours(quote.extraMinutes, locale) }) }}</span><span>{{ money(quote.extraPrice) }}</span></div>
            <div v-if="quote.extraGuests"><span>{{ tf('bk.sum.guests', { n: rules.prices.includedGuests, x: quote.extraGuests, p: money(rules.prices.extraGuest) }) }}</span><span>{{ money(quote.guestsPrice) }}</span></div>
            <div class="tot"><span>{{ t('bk.sum.total') }}</span><span>{{ money(quote.total) }}</span></div>
            <div><span>{{ t('bk.sum.advance') }}</span><span>{{ money(quote.advance) }}</span></div>
            <p v-if="form.food !== 'own'" class="bk__muted">{{ t('bk.sum.catering') }}</p>
            <p class="bk__muted">{{ t('bk.sum.note') }}</p>
          </div>

          <p v-if="submitError" class="bk__error" role="alert">{{ submitError }}</p>
          <div class="bk__actions">
            <button type="button" class="btn btn--ghost" @click="step = 'time'">{{ t('bk.back') }}</button>
            <button class="btn btn--primary" :disabled="sending">{{ sending ? t('bk.sending') : t('bk.send') }} →</button>
          </div>
        </form>

        <!-- 4. sent -->
        <div v-else class="bk__done" role="status">
          <span class="bk__tick">✓</span>
          <h3>{{ t('bk.done.title') }}</h3>
          <p>{{ t('bk.done.text') }}</p>
          <p class="bk__muted">{{ t('bk.done.code') }}</p>
          <p class="bk__code">{{ doneCode }}</p>
          <div class="bk__actions">
            <button type="button" class="btn btn--ghost" @click="restart">{{ t('bk.done.new') }}</button>
            <a :href="receiptUrl" class="btn btn--primary">{{ t('bk.done.receipt') }} →</a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bk { padding: clamp(20px, 3vw, 32px); }
.bk__steps { list-style: none; display: flex; align-items: center; flex-wrap: wrap; row-gap: 8px; margin-bottom: 24px; cursor: default; user-select: none; }
.bk__steps li { display: inline-flex; align-items: center; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted-foreground); }
.bk__steps li + li::before { content: ''; width: clamp(10px, 2.5vw, 28px); height: 1px; margin: 0 clamp(6px, 1.2vw, 12px); background: var(--border); }
.bk__steps i { width: 24px; height: 24px; margin-right: 8px; border-radius: 50%; display: grid; place-items: center; border: 1px solid var(--border); font-size: 11px; font-style: normal; letter-spacing: 0; }
.bk__steps li.done i { border-color: var(--gold); color: var(--gold); }
.bk__steps li.on { color: var(--foreground); font-weight: 600; }
.bk__steps li.on i { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }

.bk__body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: clamp(24px, 4vw, 48px); align-items: start; }

.bk__month { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.bk__month strong { font-family: var(--font-display); font-weight: 400; font-size: 1.5rem; text-transform: capitalize; }
.bk__nav { width: 40px; height: 40px; border-radius: 50%; border: 1px solid var(--ghost-border); font-size: 20px; line-height: 1; }
.bk__nav:hover:not(:disabled) { border-color: var(--gold); }
.bk__nav:disabled { opacity: .3; cursor: default; }

.bk__grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; transition: opacity .2s; }
.bk__grid.is-loading { opacity: .4; pointer-events: none; }
.bk__wd { text-align: center; font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted-foreground); padding-bottom: 4px; }
.bk__day { position: relative; height: clamp(40px, 6vw, 54px); border-radius: var(--radius); border: 1px solid var(--border); background: var(--input); font-size: 15px; transition: border-color .2s, background-color .2s; }
.bk__day:hover:not(:disabled) { border-color: var(--gold); }
.bk__day.is-free { border-color: rgb(196 167 125 / .35); }
.bk__day.is-off { opacity: .3; cursor: default; background: transparent; }
.bk__day.is-full { cursor: not-allowed; color: var(--muted-foreground); text-decoration: line-through; background: transparent; }
.bk__day.is-today { font-weight: 700; }
.bk__day.is-sel { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
.bk__dots { position: absolute; bottom: 5px; left: 50%; transform: translateX(-50%); display: flex; gap: 3px; }
.bk__dots b { width: 5px; height: 5px; border-radius: 50%; background: var(--gold); }
.bk__dots b.x { background: transparent; border: 1px solid var(--muted-foreground); }

.bk__legend { list-style: none; display: flex; gap: 16px; flex-wrap: wrap; margin-top: 14px; font-size: 12px; color: var(--muted-foreground); }
.bk__legend li { display: inline-flex; align-items: center; gap: 6px; }
.lg { width: 12px; height: 12px; border-radius: 3px; border: 1px solid var(--border); display: inline-block; }
.lg--free { border-color: rgb(196 167 125 / .6); background: var(--input); }
.lg--partial { background: linear-gradient(135deg, var(--input) 50%, rgb(196 167 125 / .5) 50%); }
.lg--full { background: transparent; opacity: .5; }

.bk__panel { min-height: 320px; scroll-margin-top: calc(var(--header-h) + 16px); }
.bk__empty { height: 100%; display: grid; align-content: center; gap: 12px; text-align: center; padding: 24px; border: 1px dashed var(--border); border-radius: calc(var(--radius) * 2); min-height: 320px; }
.bk__muted { color: var(--muted-foreground); font-size: 13px; }
.bk__date { font-family: var(--font-display); font-weight: 400; font-size: 1.6rem; margin-bottom: 16px; }
.bk__date::first-letter { text-transform: uppercase; }
.bk__form .bk__date { font-size: 1.2rem; }

.bk__pkgs { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
.bk__pkg { display: grid; gap: 4px; text-align: left; padding: 16px; border: 1px solid var(--border); border-radius: calc(var(--radius) * 2); background: var(--input); transition: border-color .2s; }
.bk__pkg strong { font-weight: 600; }
.bk__pkg:hover:not(:disabled), .bk__pkg.on { border-color: var(--gold); }
.bk__pkg.on { box-shadow: 0 0 0 1px var(--gold); }
.bk__pkg:disabled { opacity: .45; cursor: not-allowed; }
.bk__price { font-family: var(--font-display); font-size: 1.3rem; margin-top: 4px; }

.bk__label { font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted-foreground); margin: 16px 0 8px; }
.bk__label strong { color: var(--foreground); letter-spacing: normal; font-size: 15px; text-transform: none; }
.bk__chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { padding: 7px 12px; border-radius: 999px; border: 1px solid var(--border); font-size: 14px; font-variant-numeric: tabular-nums; }
.chip:hover { border-color: var(--gold); }
.chip.on { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
.bk__range { width: 100%; accent-color: var(--gold); margin: 4px 0 6px; }

.bk__tl { margin-top: 18px; }
.bk__track { position: relative; height: 36px; border-radius: var(--radius); background: var(--secondary); overflow: hidden; }
.bk__busy, .bk__mine { position: absolute; top: 0; bottom: 0; display: flex; align-items: center; justify-content: center; font-size: 11px; white-space: nowrap; overflow: hidden; }
.bk__busy { background: repeating-linear-gradient(135deg, rgb(110 98 87 / .45) 0 6px, rgb(110 98 87 / .25) 6px 12px); color: var(--muted-foreground); }
.bk__mine { background: var(--accent); color: var(--on-accent); border-radius: 3px; font-weight: 600; }
.bk__ticks { position: relative; height: 18px; font-size: 11px; color: var(--muted-foreground); }
.bk__ticks span { position: absolute; top: 4px; transform: translateX(-50%); }
.bk__ticks span:first-child { transform: none; }
.bk__ticks span:last-child { transform: translateX(-100%); }

.bk__form { display: grid; gap: 14px; }
.bk__two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.field.bad input { border-color: var(--terracotta); }
.check { display: flex; gap: 10px; align-items: center; font-size: 14px; color: var(--muted-foreground); }
.check input { accent-color: var(--gold); width: 16px; height: 16px; }
.hp { position: absolute; left: -9999px; }

.bk__sum { display: grid; gap: 6px; padding: 16px; border-radius: calc(var(--radius) * 2); background: var(--secondary); font-size: 14px; }
.bk__sum > div { display: flex; justify-content: space-between; gap: 12px; }
.bk__sum > div span:last-child { font-variant-numeric: tabular-nums; white-space: nowrap; }
.bk__sum .tot { border-top: 1px solid var(--border); padding-top: 8px; margin-top: 4px; font-weight: 700; font-size: 16px; }

.bk__actions { display: flex; justify-content: space-between; gap: 12px; margin-top: 20px; flex-wrap: wrap; }
.bk__actions .btn:disabled { opacity: .45; cursor: not-allowed; transform: none; }
.bk__error { color: var(--terracotta); font-size: 14px; margin-top: 12px; }

.bk__done { text-align: center; display: grid; gap: 10px; justify-items: center; padding: 24px 0; }
.bk__tick { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; background: var(--accent); color: var(--on-accent); font-size: 26px; }
.bk__done h3 { font-size: 2rem; }
.bk__code { font-family: var(--font-display); font-size: 2rem; letter-spacing: .12em; }

@media (max-width: 900px) {
  .bk__body { grid-template-columns: 1fr; }
}
@media (max-width: 480px) {
  .bk__pkgs, .bk__two { grid-template-columns: 1fr; }
  .bk__grid { gap: 4px; }
  .bk__actions .btn { flex: 1; padding-inline: 18px; }
}
</style>
