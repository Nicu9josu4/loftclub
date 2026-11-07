<script setup>
import { reactive, ref } from 'vue'
import { useI18n } from '@/i18n'
import { site } from '@/config/site'

const { t } = useI18n()
const events = ['birthday', 'christening', 'anniversary', 'private', 'corporate', 'cinema']
const form = reactive({ name: '', phone: '', event: 'birthday', date: '', guests: '', zone: 'loft', message: '', website: '' })
const status = ref('idle') // idle | sending | ok | error

function summary() {
  return [
    `${t('contact.name')}: ${form.name}`,
    `${t('contact.phone')}: ${form.phone}`,
    `${t('form.event')}: ${t('event.' + form.event)}`,
    `${t('form.date')}: ${form.date}`,
    `${t('form.guests')}: ${form.guests}`,
    `${t('form.budget')}: ${t('filter.' + form.zone)}`,
    form.message
  ].join('\n')
}

// Posts to public/api/contact.php (works on any PHP/cPanel host).
// If PHP isn't available (e.g. `npm run dev`), falls back to the e-mail client.
async function submit() {
  status.value = 'sending'
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}api/contact.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, eventLabel: t('event.' + form.event) })
    })
    const data = await res.json()
    if (!data.ok) throw new Error(data.error || 'failed')
    status.value = 'ok'
  } catch {
    status.value = 'error'
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent('Loft Club — ' + t('event.' + form.event))}&body=${encodeURIComponent(summary())}`
  }
}
</script>

<template>
  <section id="contact" class="section">
    <div class="container contact">
      <div class="reveal">
        <span class="eyebrow">{{ t('contact.eyebrow') }}</span>
        <h2>{{ t('contact.title') }}</h2>
        <p>{{ t('contact.desc') }}</p>
        <ul class="channels">
          <li><a :href="site.phoneHref">☎ {{ site.phone }}</a></li>
          <li><a :href="`mailto:${site.email}`">✉ {{ site.email }}</a></li>
          <li><a :href="site.social.instagram" target="_blank" rel="noopener">◎ Instagram · @loftclub.md</a></li>
          <li><a :href="site.social.telegram" target="_blank" rel="noopener">➤ Telegram · @loftclubmd</a></li>
          <li><a :href="site.mapUrl" target="_blank" rel="noopener">⌖ {{ site.address }}, {{ site.city }}</a></li>
        </ul>
      </div>

      <form class="form card" @submit.prevent="submit">
        <label class="field"><span>{{ t('contact.name') }}</span><input v-model="form.name" required autocomplete="name" /></label>
        <label class="field"><span>{{ t('contact.phone') }}</span><input v-model="form.phone" required type="tel" autocomplete="tel" placeholder="+373" /></label>
        <label class="field"><span>{{ t('form.event') }}</span>
          <select v-model="form.event"><option v-for="e in events" :key="e" :value="e">{{ t('event.' + e) }}</option></select>
        </label>
        <label class="field"><span>{{ t('form.date') }}</span><input v-model="form.date" type="date" /></label>
        <label class="field"><span>{{ t('form.guests') }}</span><input v-model="form.guests" type="number" min="1" max="60" /></label>
        <label class="field"><span>{{ t('form.budget') }}</span>
          <select v-model="form.zone">
            <option value="loft">{{ t('filter.loft') }}</option>
            <option value="panoramic">{{ t('filter.panoramic') }}</option>
            <option value="all">{{ t('pkg.estate.name') }}</option>
          </select>
        </label>
        <label class="field wide"><span>{{ t('form.requests') }}</span>
          <textarea v-model="form.message" rows="4" :placeholder="t('form.requests.ph')" />
        </label>
        <!-- honeypot -->
        <input v-model="form.website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" />
        <button class="btn btn--primary wide" :disabled="status === 'sending'">
          {{ status === 'ok' ? '✓' : t('form.submit') }} →
        </button>
      </form>
    </div>
  </section>
</template>

<style scoped>
.contact { display: grid; grid-template-columns: .9fr 1.1fr; gap: clamp(32px, 6vw, 80px); align-items: start; }
.contact h2 { font-size: clamp(2.3rem, 4.4vw, 3.5rem); margin: 16px 0; }
.contact > div > p { color: var(--muted-foreground); }
.channels { list-style: none; display: grid; gap: 14px; margin-top: 32px; }
.channels a:hover { color: var(--accent-text); }
.form { padding: clamp(24px, 4vw, 40px); display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
.wide { grid-column: 1 / -1; }
.hp { position: absolute; left: -9999px; }
@media (max-width: 860px) { .contact { grid-template-columns: 1fr; } }
@media (max-width: 520px) { .form { grid-template-columns: 1fr; } }
</style>
