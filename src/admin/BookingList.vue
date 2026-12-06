<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { call } from './api'
import { t, tf } from './i18n'
import { fmtDate, fmtRange, money } from './format'

// Bookings list with tabs (pending / upcoming / past / rejected+cancelled) and search
const emit = defineEmits(['pending'])
const VIEWS = ['pending', 'upcoming', 'past', 'closed']
const view = ref(sessionStorage.getItem('lc.view') || 'upcoming')
const q = ref('')
const items = ref([])
const loading = ref(true)
const error = ref('')
let timer

async function load() {
  loading.value = true
  error.value = ''
  try {
    const r = await call('list', { view: view.value, q: q.value })
    items.value = r.bookings
    emit('pending', r.pending)
  } catch {
    error.value = t('err.generic')
  } finally {
    loading.value = false
  }
}

watch(view, (v) => { sessionStorage.setItem('lc.view', v); load() })
watch(q, () => { clearTimeout(timer); timer = setTimeout(load, 300) })
onMounted(load)

// group rows by month for easier reading
const groups = computed(() => {
  const out = []
  for (const b of items.value) {
    const key = b.starts_at.slice(0, 7)
    let g = out[out.length - 1]
    if (!g || g.key !== key) out.push(g = { key, label: fmtDate(b.starts_at, { month: 'long', year: 'numeric' }), rows: [] })
    g.rows.push(b)
  }
  return out
})
</script>

<template>
  <h1 class="a-h1">{{ t('nav.bookings') }}</h1>

  <div class="bar">
    <div class="tabs" role="tablist">
      <button v-for="v in VIEWS" :key="v" type="button" role="tab" :aria-selected="view === v" :class="{ on: view === v }" @click="view = v">{{ t('list.' + v) }}</button>
    </div>
    <input v-model="q" class="search" type="search" :placeholder="t('list.search')" />
  </div>

  <p v-if="error" class="a-error">{{ error }}</p>
  <p v-else-if="!loading && !items.length" class="a-muted empty">{{ t('list.empty') }}</p>

  <section v-for="g in groups" :key="g.key" class="grp">
    <h2 class="grp__h">{{ g.label }}</h2>
    <a v-for="b in g.rows" :key="b.id" :href="`#/b/${b.id}`" class="row" :class="'row--' + b.status">
      <span class="when">
        <strong>{{ fmtDate(b.starts_at, { weekday: 'short', day: 'numeric', month: 'short' }) }}</strong>
        <span class="a-muted">{{ fmtRange(b) }} · {{ t('pkg.' + b.package) }}</span>
      </span>
      <span class="who">
        <template v-if="b.package === 'block'">{{ b.admin_notes || t('pkg.block') }}</template>
        <template v-else>
          <strong>{{ b.client_name || '—' }}</strong>
          <span class="a-muted">{{ t('event.' + b.event_type) }} · {{ tf('list.guests', { n: b.guests }) }}</span>
        </template>
      </span>
      <span class="money">
        <template v-if="b.package !== 'block'">
          <strong>{{ money(b.total) }}</strong>
          <span :class="b.advance_paid ? 'a-ok' : 'a-muted'">{{ b.advance_paid ? '✓ ' + t('adv.paid') : t('adv.unpaid') }}</span>
        </template>
      </span>
      <span class="a-st" :class="'a-st--' + b.status">{{ t('status.' + b.status) }}</span>
    </a>
  </section>
</template>

<style scoped>
.bar { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; margin-bottom: 20px; }
.tabs { display: flex; gap: 4px; flex-wrap: wrap; padding: 4px; border: 1px solid var(--border); border-radius: 999px; }
.tabs button { padding: 8px 14px; border-radius: 999px; font-size: 13px; color: var(--muted-foreground); }
.tabs button.on { background: var(--accent); color: var(--on-accent); }
.search { flex: 1; min-width: 200px; font: inherit; font-size: 14px; color: var(--foreground); background: var(--input); border: 1px solid var(--border); border-radius: 999px; padding: 10px 16px; }
.search:focus { outline: none; border-color: var(--gold); }
.empty { padding: 40px 0; text-align: center; }
.grp { margin-bottom: 24px; }
.grp__h { font-size: 12px; letter-spacing: .2em; text-transform: uppercase; color: var(--accent-text); margin-bottom: 8px; font-family: var(--font-sans); font-weight: 500; background: none; -webkit-text-fill-color: currentColor; }
.row { display: grid; grid-template-columns: 180px 1fr 150px 120px; gap: 14px; align-items: center; padding: 14px 16px; border: 1px solid var(--border); border-radius: calc(var(--radius) * 2); background: var(--card); margin-bottom: 8px; transition: border-color .2s; }
.row:hover { border-color: var(--gold); }
.row--pending { border-left: 3px solid var(--gold); }
.row--blocked { background: transparent; }
.row > span { display: grid; gap: 2px; min-width: 0; }
.who strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.money { text-align: right; font-variant-numeric: tabular-nums; }
.money span { font-size: 12px; }
.row .a-st { justify-self: end; }
@media (max-width: 760px) {
  .row { grid-template-columns: 1fr auto; }
  .money { text-align: left; }
}
</style>
