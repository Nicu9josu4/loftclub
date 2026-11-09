/**
 * Loft Club — structured data (schema.org, JSON-LD)
 * Vocabulary: https://schema.org/docs/schemas.html · Validator: https://validator.schema.org
 *
 * buildSchema() returns ONE JSON-LD document per page using an "@graph": every
 * node has an "@id" and the nodes reference each other, so search engines read
 * them as a single connected entity:
 *
 *   WebSite ──publisher──▶ LocalBusiness + EventVenue (Loft Club) ◀──about── WebPage
 *                               │ containsPlace                         │ mainEntity / video
 *                               ├─▶ Place  "Loft zone"                  ├─▶ FAQPage
 *                               ├─▶ Place  "Panoramic zone"             └─▶ VideoObject ×2
 *                               └─ hasOfferCatalog ─▶ OfferCatalog ─▶ Offer → Service (birthday, christening …)
 *
 * Used at build time by scripts/prerender.mjs (one call per language page).
 * Only confirmed facts go in: empty values in site.js are left out, and the
 * guest reviews on the page are NOT marked up (schema/Google rules forbid
 * self-published review stars for a business's own site).
 */

const SCHEMA = 'https://schema.org'

/** Drop keys whose value is empty ('' / null / undefined / []) */
function clean(obj) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== '' && v != null && !(Array.isArray(v) && v.length === 0))
  )
}

/** "3000 lei" → 3000 */
const toNumber = (s) => Number(String(s).replace(/[^\d.]/g, '')) || undefined

/**
 * @param {object} p
 * @param {string}   p.lang        page language: 'ro' | 'ru' | 'en'
 * @param {string[]} p.locales     all site languages
 * @param {object}   p.m           messages (texts) of this language
 * @param {object}   p.site        src/config/site.js
 * @param {object}   p.media       src/seo/media.js → seoMedia (asset paths)
 * @param {Function} p.abs         path → absolute URL (https://loftclub.md/…)
 * @param {object}   p.homePaths   { ro: '/', ru: '/ru/', en: '/en/' }
 */
export function buildSchema({ lang, locales, m, site, media, abs, homePaths }) {
  const root = abs('/')
  const pageUrl = abs(homePaths[lang])
  const s = site.seo || {}

  const id = {
    venue: `${root}#venue`,
    website: `${root}#website`,
    logo: `${root}#logo`,
    loft: `${root}#loft-zone`,
    panoramic: `${root}#panoramic-zone`,
    catalog: `${pageUrl}#services`,
    page: `${pageUrl}#webpage`,
    faq: `${pageUrl}#faq`,
    image: (key) => `${root}#image-${key}`,
    video: (key) => `${pageUrl}#video-${key}`
  }

  // ---- Images ----------------------------------------------------------------
  const image = (key) => {
    const img = media.images[key]
    return {
      '@type': 'ImageObject',
      '@id': id.image(key),
      url: abs(img.url),
      contentUrl: abs(img.url),
      width: img.width,
      height: img.height,
      caption: m[img.altKey],
      inLanguage: lang
    }
  }

  // ---- Address & contact ----------------------------------------------------
  const address = clean({
    '@type': 'PostalAddress',
    streetAddress: site.address,
    addressLocality: 'Chișinău',
    addressRegion: 'Chișinău',
    postalCode: s.postalCode,
    addressCountry: 'MD'
  })

  const contactPoint = {
    '@type': 'ContactPoint',
    contactType: 'reservations',
    telephone: site.phoneHref.replace('tel:', ''),
    email: site.email,
    availableLanguage: locales,
    areaServed: 'MD'
  }

  // ---- The two zones (Place) ------------------------------------------------
  const zone = (key, zoneId, imageKey, { area, seated, standing }) => ({
    '@type': 'Place',
    '@id': zoneId,
    name: m[`space.${key}.name`],
    description: `${m[`space.${key}.tagline`]}. ${[1, 2, 3, 4].map((n) => m[`space.${key}.f${n}`]).join('; ')}.`,
    maximumAttendeeCapacity: standing,
    image: { '@id': id.image(imageKey) },
    containedInPlace: { '@id': id.venue },
    additionalProperty: [
      { '@type': 'PropertyValue', name: m['spaces.floor'], value: area, unitCode: 'MTK', unitText: 'm²' },
      { '@type': 'PropertyValue', name: m['spaces.seated'], value: seated },
      { '@type': 'PropertyValue', name: m['spaces.standing'], value: standing }
    ],
    amenityFeature: [1, 2, 3, 4].map((n) => ({
      '@type': 'LocationFeatureSpecification',
      name: m[`space.${key}.f${n}`],
      value: true
    }))
  })

  // ---- Services offered (OfferCatalog) ---------------------------------------
  const service = (nameKey, extra = {}) => ({
    '@type': 'Offer',
    itemOffered: {
      '@type': 'Service',
      name: m[nameKey],
      provider: { '@id': id.venue },
      areaServed: { '@type': 'City', name: 'Chișinău' }
    },
    ...extra
  })

  const offers = [
    'event.birthday', 'event.christening', 'event.anniversary',
    'event.private', 'event.corporate', 'event.cinema', 'stats.catering'
  ].map((k) => service(k))

  // Rental packages with prices — only once prices are confirmed (site.showPricing)
  if (site.showPricing) {
    for (const pkg of ['soiree', 'sig']) {
      offers.push(service(`pkg.${pkg}.name`, {
        price: toNumber(m[`pkg.${pkg}.f1`]),
        priceCurrency: 'MDL',
        description: m[`pkg.${pkg}.unit`],
        availability: `${SCHEMA}/InStock`
      }))
    }
  }

  // ---- The venue (LocalBusiness + EventVenue) -------------------------------
  const venue = clean({
    '@type': ['LocalBusiness', 'EventVenue'],
    '@id': id.venue,
    name: site.name,
    alternateName: 'LoftClub',
    description: m['meta.description'],
    slogan: `${m['hero.title.1']} ${m['hero.title.em']} ${m['hero.title.2']}`,
    url: root,
    logo: {
      '@type': 'ImageObject',
      '@id': id.logo,
      url: abs('/favicon.png'),
      contentUrl: abs('/favicon.png'),
      width: 192,
      height: 192,
      caption: site.name
    },
    image: Object.keys(media.images).map((k) => ({ '@id': id.image(k) })),
    telephone: contactPoint.telephone,
    email: site.email,
    address,
    geo: s.geo ? { '@type': 'GeoCoordinates', latitude: s.geo.lat, longitude: s.geo.lng } : null,
    hasMap: site.mapUrl,
    areaServed: { '@type': 'City', name: 'Chișinău' },
    contactPoint,
    knowsLanguage: locales,
    currenciesAccepted: 'MDL',
    priceRange: s.priceRange,
    openingHours: s.openingHours,
    foundingDate: s.foundingDate,
    maximumAttendeeCapacity: 50,
    publicAccess: false,
    smokingAllowed: false,
    containsPlace: [{ '@id': id.loft }, { '@id': id.panoramic }],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      '@id': id.catalog,
      name: `${site.name} — ${m['form.event']}`,
      itemListElement: offers
    },
    sameAs: Object.values(site.social)
  })

  // ---- Website & this page --------------------------------------------------
  const website = {
    '@type': 'WebSite',
    '@id': id.website,
    url: root,
    name: site.name,
    alternateName: site.domain,
    inLanguage: locales,
    publisher: { '@id': id.venue }
  }

  const videos = Object.entries(media.videos).map(([key, v]) => ({
    '@type': 'VideoObject',
    '@id': id.video(key),
    name: m[v.altKey],
    description: m[v.altKey],
    thumbnailUrl: abs(v.poster),
    contentUrl: abs(v.url),
    encodingFormat: 'video/mp4',
    uploadDate: s.mediaPublished,
    duration: `PT${v.seconds}S`,
    width: v.width,
    height: v.height,
    inLanguage: lang,
    isFamilyFriendly: true,
    contentLocation: { '@id': id.venue }
  }))

  const webpage = {
    '@type': 'WebPage',
    '@id': id.page,
    url: pageUrl,
    name: m['meta.title'],
    description: m['meta.description'],
    keywords: m['meta.keywords'],
    inLanguage: lang,
    isPartOf: { '@id': id.website },
    about: { '@id': id.venue },
    mainEntity: { '@id': id.venue },
    primaryImageOfPage: { '@id': id.image('hero') },
    hasPart: { '@id': id.faq },
    video: videos.map((v) => ({ '@id': v['@id'] })),
    // the same page in the other languages
    workTranslation: locales.filter((l) => l !== lang).map((l) => ({ '@id': `${abs(homePaths[l])}#webpage` }))
  }

  // ---- FAQ ------------------------------------------------------------------
  const faq = {
    '@type': 'FAQPage',
    '@id': id.faq,
    url: `${pageUrl}#faq`,
    name: m['faq.title'],
    inLanguage: lang,
    isPartOf: { '@id': id.page },
    about: { '@id': id.venue },
    mainEntity: [1, 2, 3, 4, 5].map((n) => ({
      '@type': 'Question',
      name: m[`faq.q${n}`],
      acceptedAnswer: { '@type': 'Answer', text: m[`faq.a${n}`] }
    }))
  }

  return {
    '@context': SCHEMA,
    '@graph': [
      venue,
      zone('loft', id.loft, 'loftZone', { area: 75, seated: 25, standing: 40 }),
      zone('panoramic', id.panoramic, 'panoramicZone', { area: 75, seated: 20, standing: 30 }),
      ...Object.keys(media.images).map(image),
      website,
      webpage,
      faq,
      ...videos
    ]
  }
}
