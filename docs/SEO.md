# Getting Loft Club found on Google and Yandex

## What the site already does (automatic on every `npm run build`)

| | |
|---|---|
| **One address per language** | `https://loftclub.md/` (RO) · `/ru/` · `/en/` — each is indexed separately, so people searching in Russian find the Russian page |
| **Pre-rendered HTML** | every page ships its full text in the HTML, so Google *and* Yandex read it without running JavaScript |
| **Titles & descriptions** | per language, written for searches like *sală evenimente Chișinău*, *зал для мероприятий Кишинёв* |
| **hreflang + canonical** | tells search engines the three pages are translations of each other, and which address is the main one |
| **Structured data** | `src/seo/schema.js` — one schema.org `@graph` per language: `LocalBusiness`+`EventVenue` (address, contacts, languages, photos, Instagram/Telegram), the two zones as `Place` (area, capacity, features), services as `OfferCatalog`, `WebSite`, `WebPage`, `FAQPage` and 2 `VideoObject`s. Guest reviews are intentionally **not** marked up (self-published review stars are not allowed). |
| **sitemap.xml** | `https://loftclub.md/sitemap.xml` — all pages, language links and venue photos |
| **robots.txt** | allows everything except `/api/`, points to the sitemap |
| **404 page** | unknown addresses return a real 404 (not indexed) |
| **Share previews** | Facebook / Telegram / Viber / WhatsApp show the logo card |

## What you need to do (once)

### 1. Go live first
The site must be online at **https://loftclub.md** with SSL working, and Plesk's
document root set to `httpdocs/dist`. Check these open in a browser:
- https://loftclub.md/ · https://loftclub.md/ru/ · https://loftclub.md/en/
- https://loftclub.md/sitemap.xml · https://loftclub.md/robots.txt

### 2. Google Search Console — https://search.google.com/search-console
> **Done:** verified with the **HTML file** method —
> `public/google3e02fbfa71cac533.html` is published at
> `https://loftclub.md/google3e02fbfa71cac533.html`. **Never delete this file**, or Google
> will lose the verification. (The HTML-tag steps below are an alternative and aren't needed.)

1. **Add property** → choose **URL prefix** → `https://loftclub.md/`
2. Pick **HTML tag** verification. Google shows something like
   `<meta name="google-site-verification" content="AbC123…" />`
3. Copy only the `content` value into `src/config/site.js` → `verification.google`
4. Rebuild and upload (`npm run build`), then click **Verify** in Search Console.
5. **Sitemaps** → enter `sitemap.xml` → Submit.
6. **URL inspection** → paste `https://loftclub.md/` → **Request indexing**. Repeat for `/ru/` and `/en/`.

### 3. Yandex Webmaster — https://webmaster.yandex.com
1. **Add site** → `https://loftclub.md`
2. Choose **Meta tag**, copy the `content` value into `verification.yandex` in `src/config/site.js`, rebuild, upload, then **Check**.
3. **Indexing → Sitemap files** → add `https://loftclub.md/sitemap.xml`
4. **Indexing → Reindex pages** → add the three addresses.
5. **Site information → Regional settings** → set region **Chișinău / Moldova**.

### 4. Maps listings — the biggest win for a local venue
Most people find venues through the map block at the top of the results.
- **Google Business Profile** — https://business.google.com → add "Loft Club",
  category *Event venue* (Sală de evenimente), address Str. Cuza Vodă 30/1, phone,
  website `https://loftclub.md`, hours, and 10+ real photos. Ask happy clients to leave Google reviews.
- **Yandex Business** — https://business.yandex.com → same details (shows on Yandex Maps and in search).
- Optional: list on local directories (e.g. 999.md, point.md catalogs) with a link to the site.

### 5. Fill in the remaining business details
In `src/config/site.js` → `seo`, add only confirmed values (empty ones are left out):
`postalCode`, `geo` (coordinates from Google Maps), `priceRange`, `openingHours`.
They appear in Google/Yandex rich results and the map listing.

## What to expect
- Pages usually appear in Google within **a few days to 2 weeks** after verification;
  Yandex often takes **1–3 weeks**.
- Ranking for competitive phrases (*sală pentru zile de naștere Chișinău*) grows with
  Google/Yandex reviews, Instagram posts linking to the site, and fresh photos.
- Check progress in Search Console → **Performance** and Yandex Webmaster → **Search queries**.

## Useful checks
- Google Rich Results test: https://search.google.com/test/rich-results (paste the site URL)
- Yandex structured-data validator: https://webmaster.yandex.com/tools/microtest/
- PageSpeed: https://pagespeed.web.dev
