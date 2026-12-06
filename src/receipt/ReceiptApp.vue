<script setup>
import { computed, onMounted, ref } from 'vue'
import { t, lang, langs } from './i18n'
import { site } from '@/config/site'

// Client receipt: https://loftclub.md/bon/K7M2-X9QA — read-only, can be downloaded as PDF.
const code = (location.pathname.match(/\/bon\/([^/?#]+)/)?.[1] || new URLSearchParams(location.search).get('c') || '').toUpperCase()
const b = ref(null)
const company = ref({})
const state = ref('loading') // loading | ok | notFound | error
const pdfBusy = ref(false)

const LOC = { ro: 'ro-MD', ru: 'ru-RU', en: 'en-GB' }
const money = (n) => new Intl.NumberFormat(LOC[lang.value]).format(n || 0) + ' lei'
const asDate = (s) => new Date(s + ':00Z')
const fmtDate = (s, o) => new Intl.DateTimeFormat(LOC[lang.value], { ...o, timeZone: 'UTC' }).format(asDate(s))
const hours = (min) => [Math.floor(min / 60) ? `${Math.floor(min / 60)}h` : '', min % 60 ? `${min % 60}min` : ''].filter(Boolean).join(' ')

onMounted(async () => {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}api/receipt.php?code=${encodeURIComponent(code)}`)
    const data = await res.json()
    if (!data.ok) {
      state.value = data.error === 'not_found' ? 'notFound' : 'error'
      return
    }
    b.value = data.booking
    company.value = data.company || {}
    if (langs.includes(b.value.lang)) lang.value = b.value.lang
    state.value = 'ok'
  } catch {
    state.value = 'error'
  }
})

// One description of the receipt, used both for the page and for the PDF
const model = computed(() => {
  const x = b.value
  if (!x) return null
  const nextDay = x.ends_at.slice(0, 10) !== x.starts_at.slice(0, 10)
  const food = t('food.' + x.food) + (x.food === 'mixed' && x.catering_guests ? ` (${t('people', { n: x.catering_guests })})` : '')
  const date = fmtDate(x.starts_at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const event = [
    [t('date'), date.charAt(0).toUpperCase() + date.slice(1)],
    [t('time'), `${x.starts_at.slice(11)} – ${x.ends_at.slice(11)}${nextDay ? ` (${t('nextDay')})` : ''}`],
    [t('package'), t('pkg.' + x.package)],
    [t('type'), t('event.' + x.event_type)],
    [t('guests'), `${x.guests}${x.standing ? ` (${t('standing')})` : ''}`],
    [t('food'), food]
  ]
  if (x.preferences) event.push([t('preferences'), x.preferences])
  const client = [[t('client'), x.client_name], ['', x.client_phone], ['', x.client_email]].filter((r) => r[1])

  const price = []
  if (x.price_manual) {
    price.push([t('pkg.' + x.package), money(x.total)])
  } else {
    if (x.base_price) price.push([t('base') + ' · ' + t('pkg.' + x.package), money(x.base_price)])
    if (x.extra_minutes) price.push([t('extra', { h: hours(x.extra_minutes) }), money(x.extra_price)])
    if (x.guests_price) price.push([t('extraGuests'), money(x.guests_price)])
    if (x.discount) price.push([t('discount'), '− ' + money(x.discount)])
  }
  const advance = [t('advance') + ' · ' + (x.advance_paid ? t('adv.paid') + (x.advance_method ? ', ' + t('adv.' + x.advance_method) : '') : t('adv.unpaid')), money(x.advance)]
  const rest = Math.max(0, x.total - (x.advance_paid ? x.advance : 0))

  const c = company.value
  const pay = [
    c.name && ['', c.name],
    c.idno && [t('c.idno'), c.idno],
    c.address && ['', c.address],
    c.bank && [t('c.bank'), c.bank],
    c.iban && [t('c.iban'), c.iban],
    c.mia && [t('c.mia'), c.mia]
  ].filter(Boolean)

  return {
    status: x.status,
    statusText: t('st.' + x.status),
    event, client, price, advance,
    total: money(x.total),
    rest: money(rest),
    catering: x.food !== 'own',
    pay,
    note: c.note || '',
    contact: [c.phone || site.phone, c.email || site.email, `${site.address}, ${site.city}`, site.domain].filter(Boolean),
    issued: fmtDate(x.created_at, { day: 'numeric', month: 'long', year: 'numeric' })
  }
})

const printPage = () => window.print()

async function downloadPdf() {
  pdfBusy.value = true
  try {
    const { makePdf } = await import('./pdf.js')
    await makePdf(model.value, { code, t })
  } finally {
    pdfBusy.value = false
  }
}
</script>

<template>
  <main class="r">
    <div class="r__tools">
      <div class="r__langs">
        <button v-for="l in langs" :key="l" type="button" :class="{ on: l === lang }" @click="lang = l">{{ l }}</button>
      </div>
      <template v-if="state === 'ok'">
        <button type="button" class="r__btn" @click="printPage">{{ t('print') }}</button>
        <button type="button" class="r__btn r__btn--primary" :disabled="pdfBusy" @click="downloadPdf">{{ pdfBusy ? '…' : '↓ ' + t('pdf') }}</button>
      </template>
    </div>

    <p v-if="state === 'loading'" class="r__msg">{{ t('loading') }}</p>
    <p v-else-if="state !== 'ok'" class="r__msg">{{ t(state) }}</p>

    <article v-else class="r__paper">
      <header class="r__head">
        <div>
          <div class="r__brand">Loft Club</div>
          <div class="r__sub">{{ t('title') }}</div>
        </div>
        <div class="r__code">
          <span>{{ t('code') }}</span>
          <strong>{{ code }}</strong>
        </div>
      </header>

      <p class="r__status" :class="'is-' + model.status">{{ model.statusText }}</p>

      <section>
        <h2>{{ t('event') }}</h2>
        <dl><template v-for="(r, i) in model.event" :key="i"><dt>{{ r[0] }}</dt><dd>{{ r[1] }}</dd></template></dl>
      </section>

      <section>
        <h2>{{ t('client') }}</h2>
        <p v-for="(r, i) in model.client" :key="i">{{ r[1] }}</p>
      </section>

      <section>
        <h2>{{ t('payment') }}</h2>
        <div v-for="(r, i) in model.price" :key="i" class="r__line"><span>{{ r[0] }}</span><span>{{ r[1] }}</span></div>
        <div class="r__line r__total"><span>{{ t('total') }}</span><span>{{ model.total }}</span></div>
        <div class="r__line"><span>{{ model.advance[0] }}</span><span>{{ model.advance[1] }}</span></div>
        <div class="r__line r__rest"><span>{{ t('rest') }}</span><span>{{ model.rest }}</span></div>
        <p v-if="model.catering" class="r__muted">{{ t('catering') }}</p>
      </section>

      <section v-if="model.pay.length || model.note">
        <h2>{{ t('payTo') }}</h2>
        <dl v-if="model.pay.length"><template v-for="(r, i) in model.pay" :key="i"><dt>{{ r[0] }}</dt><dd>{{ r[1] }}</dd></template></dl>
        <p v-if="model.note" class="r__note">{{ model.note }}</p>
      </section>

      <footer class="r__foot">
        <span v-for="c in model.contact" :key="c">{{ c }}</span>
        <span>{{ t('issued') }}: {{ model.issued }}</span>
      </footer>
    </article>
  </main>
</template>

<style>
.r { max-width: 760px; margin: 0 auto; padding: 24px 16px 64px; }
.r__tools { display: flex; gap: 10px; justify-content: flex-end; align-items: center; flex-wrap: wrap; margin-bottom: 16px; }
.r__langs { display: flex; gap: 2px; margin-right: auto; }
.r__langs button { padding: 6px 10px; border-radius: 999px; font-size: 12px; text-transform: uppercase; letter-spacing: .1em; color: var(--muted-foreground); }
.r__langs button.on { background: var(--accent); color: var(--on-accent); }
.r__btn { padding: 10px 18px; border-radius: 999px; font-size: 13px; font-weight: 600; border: 1px solid var(--ghost-border); }
.r__btn--primary { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
.r__msg { text-align: center; padding: 80px 0; color: var(--muted-foreground); }

/* the receipt itself is always "paper": ivory with charcoal ink, in both site themes */
.r__paper { background: #fffdf9; color: #171717; border-radius: 12px; padding: clamp(22px, 5vw, 48px); box-shadow: 0 30px 70px -30px rgb(0 0 0 / .5); }
.r__head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding-bottom: 18px; border-bottom: 1px solid #c4a77d; }
.r__brand { font-family: var(--font-display); font-size: 2rem; line-height: 1; }
.r__sub { margin-top: 6px; font-size: 11px; letter-spacing: .24em; text-transform: uppercase; color: #846539; }
.r__code { text-align: right; display: grid; gap: 2px; }
.r__code span { font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: #6e6257; }
.r__code strong { font-family: var(--font-display); font-size: 1.5rem; letter-spacing: .1em; font-weight: 400; }
.r__status { margin: 18px 0 8px; display: inline-block; padding: 6px 14px; border-radius: 999px; font-size: 13px; font-weight: 600; background: #efe9df; color: #6e6257; }
.r__status.is-approved { background: #e3f1e6; color: #2f7a46; }
.r__status.is-rejected, .r__status.is-cancelled { background: #f5e4df; color: #a85f4b; }
.r__paper section { padding: 16px 0; border-bottom: 1px solid #ece5d9; }
.r__paper h2 { font-family: var(--font-sans); font-size: 11px; letter-spacing: .22em; text-transform: uppercase; color: #846539; font-weight: 600; margin-bottom: 10px; background: none; -webkit-text-fill-color: currentColor; }
.r__paper dl { display: grid; grid-template-columns: max-content 1fr; gap: 6px 18px; font-size: 15px; }
.r__paper dt { color: #6e6257; }
.r__paper dd { white-space: pre-line; }
.r__paper p { font-size: 15px; }
.r__line { display: flex; justify-content: space-between; gap: 16px; padding: 4px 0; font-size: 15px; }
.r__line span:last-child { white-space: nowrap; font-variant-numeric: tabular-nums; }
.r__total { border-top: 1px solid #ece5d9; margin-top: 6px; padding-top: 10px; font-weight: 700; font-size: 17px; }
.r__rest { font-weight: 600; }
.r__muted, .r__note { color: #6e6257; font-size: 13px !important; margin-top: 8px; white-space: pre-line; }
.r__foot { display: flex; flex-wrap: wrap; gap: 6px 18px; padding-top: 16px; font-size: 12px; color: #6e6257; }

@media print {
  body { background: #fff !important; }
  .r__tools { display: none; }
  .r { padding: 0; }
  .r__paper { box-shadow: none; padding: 0; }
}
</style>
