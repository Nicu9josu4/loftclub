// Central business data — edit here, every component reads from this file.
export const site = {
  name: 'Loft Club',
  domain: 'loftclub.md',
  // Public address of the live site — used for sitemap.xml, canonical/hreflang links
  // and share previews. Override at build time with SITE_URL=https://… if needed.
  url: 'https://loftclub.md',
  phone: '+373 68 886 345',
  phoneHref: 'tel:+37368886345',
  email: 'events@loftclub.md',
  address: 'Str. Cuza Vodă 30/1',
  city: 'Chișinău, Moldova',
  mapUrl: 'https://maps.google.com/?q=Str.+Cuza+Vod%C4%83+30%2F1,+Chi%C8%99in%C4%83u',
  social: {
    instagram: 'https://www.instagram.com/loftclub.md/',
    telegram: 'https://t.me/loftclubmd'
  },
  // Pricing was present in the Lovable source but hidden on the live site.
  // Set to true once the prices are confirmed.
  showPricing: false,

  // Winter decorations: snow, garland, frost. They switch on and off by themselves
  // (dates as MM-DD). enabled: false hides them. Preview any time with ?iarna=1.
  winter: { enabled: true, from: '12-01', to: '02-29' },

  // Search engines — paste only the code (the `content` value) each service gives you.
  //   Google Search Console → Add property → "HTML tag" method
  //   Yandex Webmaster      → Add site     → "Meta tag" method
  verification: {
    google: '',
    yandex: ''
  },
  // Local-business details for Google/Yandex structured data. Empty values are
  // simply left out — fill in only what is confirmed.
  seo: {
    postalCode: '',      // e.g. 'MD-2001'
    geo: null,           // e.g. { lat: 47.02, lng: 28.83 } — right-click the place in Google Maps to copy
    priceRange: '',      // e.g. '3000–3500 MDL'
    openingHours: [],    // e.g. ['Mo-Su 10:00-23:00']
    foundingDate: '',    // e.g. '2024' — year Loft Club opened
    mediaPublished: '2026-11-08' // date the current photos/videos went online (VideoObject uploadDate)
  }
}
