// Build step 3 of 3 (see "build" in package.json):
//   1. vite build                       → dist/        (browser app)
//   2. vite build --ssr …               → dist-ssr/    (temporary renderer)
//   3. node scripts/prerender.mjs       → writes real HTML for every page + SEO files
//
// Output in dist/:
//   index.html      Romanian home   (https://loftclub.md/)
//   ru/index.html   Russian home    (https://loftclub.md/ru/)
//   en/index.html   English home    (https://loftclub.md/en/)
//   404.html        "Page not found" (noindex; served by .htaccess ErrorDocument)
//   sitemap.xml     all pages + language alternates + images
//   robots.txt      allows crawling, points to the sitemap
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const ssrDir = join(root, 'dist-ssr')
const ssrEntry = join(ssrDir, 'entry-server.js')

if (!existsSync(join(dist, 'index.html')) || !existsSync(ssrEntry)) {
  console.error('prerender: run the full `npm run build` (client + SSR builds) first.')
  process.exit(1)
}

const { render, messages, locales, homePaths, defaultLocale, site } = await import(pathToFileURL(ssrEntry).href)

const base = (process.env.VITE_BASE || '/').replace(/\/?$/, '/')
const siteUrl = (process.env.SITE_URL || site.url).replace(/\/+$/, '')
const abs = (path) => siteUrl + base + path.replace(/^\//, '')
const today = new Date().toISOString().slice(0, 10)
const OG_LOCALE = { ro: 'ro_MD', ru: 'ru_MD', en: 'en_US' }

const template = readFileSync(join(dist, 'index.html'), 'utf8')

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`

function structuredData(lang) {
  const m = messages[lang]
  const url = abs(homePaths[lang])
  const s = site.seo || {}
  const business = {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'EventVenue'],
    '@id': `${abs('/')}#venue`,
    name: site.name,
    description: m['meta.description'],
    url,
    logo: abs('/favicon.png'),
    image: [abs('/og-image.png')],
    telephone: site.phoneHref.replace('tel:', ''),
    email: site.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.address,
      addressLocality: 'Chișinău',
      addressCountry: 'MD',
      ...(s.postalCode ? { postalCode: s.postalCode } : {})
    },
    ...(s.geo ? { geo: { '@type': 'GeoCoordinates', latitude: s.geo.lat, longitude: s.geo.lng } } : {}),
    ...(s.priceRange ? { priceRange: s.priceRange } : {}),
    ...(s.openingHours?.length ? { openingHours: s.openingHours } : {}),
    hasMap: site.mapUrl,
    maximumAttendeeCapacity: 50,
    sameAs: Object.values(site.social)
  }
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: lang,
    mainEntity: [1, 2, 3, 4, 5].map((n) => ({
      '@type': 'Question',
      name: m[`faq.q${n}`],
      acceptedAnswer: { '@type': 'Answer', text: m[`faq.a${n}`] }
    }))
  }
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    url: abs('/'),
    inLanguage: locales
  }
  return [business, faq, website].map(jsonLd).join('\n    ')
}

function verificationTags() {
  const v = site.verification || {}
  return [
    v.google && `<meta name="google-site-verification" content="${esc(v.google)}" />`,
    v.yandex && `<meta name="yandex-verification" content="${esc(v.yandex)}" />`
  ].filter(Boolean).join('\n    ')
}

function page({ lang, appHtml, head, title, description }) {
  return template
    .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(description)}" />`)
    .replace('<!--seo-head-->', head)
    .replace('<!--app-html-->', appHtml)
}

function writePage(relPath, html) {
  const file = join(dist, relPath)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
  console.log(`  ✓ ${relPath}`)
}

console.log('Pre-rendering pages…')
const images = new Set()

for (const lang of locales) {
  const m = messages[lang]
  const url = abs(homePaths[lang])
  const appHtml = await render(homePaths[lang])
  // venue photos on the page → listed in the sitemap for Google/Yandex image search
  for (const [, src] of appHtml.matchAll(/\ssrc="([^"]+\.(?:jpe?g|png|webp))"/g)) images.add(src)

  const alternates = locales
    .map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(homePaths[l])}" />`)
    .concat(`<link rel="alternate" hreflang="x-default" href="${abs(homePaths[defaultLocale])}" />`)

  const head = [
    `<link rel="canonical" href="${url}" />`,
    ...alternates,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    verificationTags(),
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(site.name)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(m['meta.title'])}" />`,
    `<meta property="og:description" content="${esc(m['meta.description'])}" />`,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}" />`,
    ...locales.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALE[l]}" />`),
    `<meta property="og:image" content="${abs('/og-image.png')}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(site.name)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    structuredData(lang)
  ].filter(Boolean).join('\n    ')

  const rel = homePaths[lang] === '/' ? 'index.html' : `${homePaths[lang].replace(/^\/|\/$/g, '')}/index.html`
  writePage(rel, page({ lang, appHtml, head, title: m['meta.title'], description: m['meta.description'] }))
}

// 404 page (Romanian, not indexed)
{
  const m = messages[defaultLocale]
  const appHtml = await render('/404')
  writePage('404.html', page({
    lang: defaultLocale,
    appHtml,
    head: `<meta name="robots" content="noindex, follow" />`,
    title: `404 — ${m['notfound.title']} · ${site.name}`,
    description: m['meta.description']
  }))
}

// sitemap.xml — every language version, with hreflang alternates and photos
const imageXml = [...images].map((src) => `    <image:image><image:loc>${abs(src)}</image:loc></image:image>`).join('\n')
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${locales.map((lang) => `  <url>
    <loc>${abs(homePaths[lang])}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${lang === defaultLocale ? '1.0' : '0.9'}</priority>
${locales.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${abs(homePaths[l])}" />`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(homePaths[defaultLocale])}" />
${imageXml}
  </url>`).join('\n')}
</urlset>
`
writeFileSync(join(dist, 'sitemap.xml'), sitemap)
console.log('  ✓ sitemap.xml')

writeFileSync(join(dist, 'robots.txt'), `# ${site.name} — ${siteUrl}
User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${abs('/sitemap.xml')}
`)
console.log('  ✓ robots.txt')

rmSync(ssrDir, { recursive: true, force: true })
console.log(`Done — site URL: ${abs('/')}`)
