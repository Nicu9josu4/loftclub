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

const { render, messages, locales, homePaths, defaultLocale, site, buildSchema, seoMedia } = await import(pathToFileURL(ssrEntry).href)

const base = (process.env.VITE_BASE || '/').replace(/\/?$/, '/')
const siteUrl = (process.env.SITE_URL || site.url).replace(/\/+$/, '')
const abs = (path) => siteUrl + base + path.replace(/^\//, '')
const today = new Date().toISOString().slice(0, 10)
const OG_LOCALE = { ro: 'ro_MD', ru: 'ru_MD', en: 'en_US' }

const template = readFileSync(join(dist, 'index.html'), 'utf8')

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`

// Structured data (schema.org JSON-LD) — built by src/seo/schema.js
function structuredData(lang) {
  const graph = buildSchema({ lang, locales, m: messages[lang], site, media: seoMedia, abs, homePaths })
  return jsonLd(graph)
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
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />`,
    `<meta name="keywords" content="${esc(m['meta.keywords'])}" />`,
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

// ---------------------------------------------------------------------------
// sitemap.xml — regenerated on every build so photo/video URLs (which carry a
// content hash) are always current. Lists every indexable page:
//   https://loftclub.md/   (RO)   https://loftclub.md/ru/   https://loftclub.md/en/
// Not listed on purpose: 404.html (noindex), the Google verification file,
// /api/, /admin/, /bon/ (receipts) and #section anchors (they are parts of a page, not pages).
// To add a new page later: add its route, pre-render it above and add it to SITEMAP_PAGES.
// ---------------------------------------------------------------------------
const SITEMAP_PAGES = locales.map((lang) => ({
  lang,
  loc: abs(homePaths[lang]),
  priority: lang === defaultLocale ? '1.0' : '0.9',
  changefreq: 'monthly',
  // the same page in every language (hreflang)
  alternates: [
    ...locales.map((l) => ({ hreflang: l, href: abs(homePaths[l]) })),
    { hreflang: 'x-default', href: abs(homePaths[defaultLocale]) }
  ]
}))

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

const imageXml = [...images]
  .map((src) => `    <image:image>\n      <image:loc>${xml(abs(src))}</image:loc>\n    </image:image>`)
  .join('\n')

// Google/Yandex video sitemap entries (title/description in the page's language)
const videoXml = (lang) => Object.values(seoMedia.videos).map((v) => `    <video:video>
      <video:thumbnail_loc>${xml(abs(v.poster))}</video:thumbnail_loc>
      <video:title>${xml(messages[lang][v.altKey])}</video:title>
      <video:description>${xml(`${messages[lang][v.altKey]} — ${site.name}, Chișinău`)}</video:description>
      <video:content_loc>${xml(abs(v.url))}</video:content_loc>
      <video:duration>${v.seconds}</video:duration>
      <video:publication_date>${site.seo?.mediaPublished || today}</video:publication_date>
      <video:family_friendly>yes</video:family_friendly>
    </video:video>`).join('\n')

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<!-- ${site.name} — generated by scripts/prerender.mjs on ${today}. Do not edit by hand. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${SITEMAP_PAGES.map((p) => `  <url>
    <loc>${xml(p.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
${p.alternates.map((a) => `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${xml(a.href)}" />`).join('\n')}
${imageXml}
${videoXml(p.lang)}
  </url>`).join('\n')}
</urlset>
`
writeFileSync(join(dist, 'sitemap.xml'), sitemap)
console.log(`  ✓ sitemap.xml (${SITEMAP_PAGES.length} pages, ${images.size} photos, ${Object.keys(seoMedia.videos).length} videos per page)`)

writeFileSync(join(dist, 'robots.txt'), `# ${site.name} — ${siteUrl}
User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /bon/

Sitemap: ${abs('/sitemap.xml')}
`)
console.log('  ✓ robots.txt')

rmSync(ssrDir, { recursive: true, force: true })
console.log(`Done — site URL: ${abs('/')}`)
