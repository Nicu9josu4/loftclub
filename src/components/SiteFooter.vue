<script setup>
import { useI18n } from '@/i18n'
import { site } from '@/config/site'
import logo from '@/assets/images/logo.png'

const { t } = useI18n()
const year = new Date().getFullYear()
const links = ['spaces', 'gallery', 'faq', 'about']
</script>

<template>
  <footer class="footer">
    <div class="container footer__grid">
      <div>
        <div class="brand"><img :src="logo" alt="" width="40" height="40" /> {{ site.name }}</div>
        <p>{{ t('foot.tagline') }}</p>
        <div class="social">
          <a :href="site.social.instagram" target="_blank" rel="noopener">Instagram</a>
          <a :href="site.social.telegram" target="_blank" rel="noopener">Telegram</a>
        </div>
      </div>
      <div>
        <h4>{{ t('foot.visit') }}</h4>
        <a :href="site.mapUrl" target="_blank" rel="noopener">{{ site.address }}<br />{{ site.city }}</a>
        <a :href="site.phoneHref">{{ site.phone }}</a>
        <a :href="`mailto:${site.email}`">{{ site.email }}</a>
      </div>
      <div>
        <h4>{{ t('foot.explore') }}</h4>
        <RouterLink v-for="l in links" :key="l" :to="{ path: '/', hash: '#' + l }">{{ t('nav.' + l) }}</RouterLink>
      </div>
      <div>
        <h4>{{ t('foot.ceo') }}</h4>
        <p>{{ t('foot.ceo.desc') }}</p>
        <a :href="site.phoneHref" class="btn btn--primary">{{ t('foot.ceo.cta') }}</a>
      </div>
    </div>
    <div class="container footer__bottom">
      <span>© {{ year }} {{ site.name }}. {{ t('foot.rights') }}</span>
      <span>{{ site.domain }}</span>
    </div>
  </footer>
</template>

<style scoped>
.footer { position: relative; background: radial-gradient(900px 320px at 50% 0%, rgb(124 129 137 / .14), transparent 70%), var(--ink); padding-top: 80px; }
.footer::before { content: ""; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: var(--gradient-hairline); }
.footer__grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1.2fr; gap: 40px; }
.footer__grid > div { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }
.footer p, .footer a { color: var(--muted-foreground); font-size: 14px; }
.footer a:hover { color: var(--accent-text); }
.footer .btn { color: var(--on-accent); }
.brand { display: flex; align-items: center; gap: 12px; font-family: var(--font-serif); font-size: 1.6rem; }
.brand img { border-radius: 6px; }
h4 { font-size: 11px; letter-spacing: .25em; text-transform: uppercase; color: var(--accent-text); font-weight: 600; }
.social { display: flex; gap: 16px; }
.footer__bottom { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-top: 56px; padding-block: 24px; border-top: 1px solid var(--border); font-size: 12px; color: var(--muted-foreground); }
@media (max-width: 900px) { .footer__grid { grid-template-columns: 1fr 1fr; } }
@media (max-width: 560px) { .footer__grid { grid-template-columns: 1fr; } }
</style>
