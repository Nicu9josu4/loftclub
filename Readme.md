# Loft Club — loftclub.md

Website for **Loft Club**, a private 150 m² event venue in Chișinău (Str. Cuza Vodă 30/1).
Vue 3 + Vite, ported from the Lovable prototype (`bespoke-venue-pro.lovable.app`).
Builds to plain static, pre-rendered files, so it runs on any shared host (Plesk/cPanel/Apache).

- Business analysis (Instagram + Lovable prototype): [docs/ANALYSIS.md](docs/ANALYSIS.md)
- **Google / Yandex setup:** [docs/SEO.md](docs/SEO.md)
- **Booking system** (calendar, admin panel `/admin/`, receipts `/bon/CODE`, PostgreSQL + PHP): [docs/BOOKING.md](docs/BOOKING.md)

## Pages

| URL | Language |
|---|---|
| `/` | Romanian (default) |
| `/ru/` | Russian |
| `/en/` | English |

`npm run build` pre-renders each language to real HTML and generates `sitemap.xml`,
`robots.txt` and `404.html` (see `scripts/prerender.mjs`).

## Project structure

```
├─ index.html                 # HTML template (SEO tags are filled in per language at build)
├─ public/                    # copied as-is into dist/
│  ├─ .htaccess               # HTTPS, www→non-www, 404 page, gzip, caching (Apache)
│  ├─ api/contact.php         # contact form → e-mail (PHP mail())
│  └─ favicon.png, apple-touch-icon.png, og-image.png
├─ src/
│  ├─ entry-client.js         # browser start-up (hydrates the pre-rendered page)
│  ├─ entry-server.js         # build-time renderer used by scripts/prerender.mjs
│  ├─ app.js / App.vue
│  ├─ router/index.js         # one route per language + 404
│  ├─ config/site.js          # phone, e-mail, address, socials, Cal.com, SEO + verification codes
│  ├─ seo/schema.js           # schema.org structured data (JSON-LD @graph) per language
│  ├─ seo/media.js            # photos/videos referenced by the structured data
│  ├─ i18n/                   # RO (default), RU, EN — flat keys
│  ├─ composables/            # useReveal, useTheme
│  ├─ assets/{images,styles}
│  ├─ components/             # one file per page section
│  └─ views/                  # HomeView, NotFoundView
├─ scripts/prerender.mjs      # writes per-language HTML, sitemap.xml, robots.txt, 404.html
├─ scripts/deploy-ftp.mjs     # FTP/FTPS upload of dist/
├─ .github/workflows/deploy.yml
└─ _legacy/                   # previous .NET template + AURA test page (safe to delete)
```

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # → dist/
npm run preview    # serve dist/ locally
```

Edit business data in `src/config/site.js`, texts in `src/i18n/locales/*.json`,
photos in `src/assets/images` (+ list in `GallerySection.vue`).

## Deploy to a .md host (hoster.md, host.md, nic.md, etc.)

Any of these three ways works:

**A. cPanel File Manager (no tools)**
1. `npm run build`
2. Zip the *contents* of `dist/` (including the hidden `.htaccess`).
3. cPanel → File Manager → `public_html` → Upload → Extract.

**B. FTP from your PC**
1. `cp .env.example .env` and fill `FTP_HOST`, `FTP_USER`, `FTP_PASSWORD`, `FTP_REMOTE_DIR`.
2. `npm run deploy` (builds + uploads).

**C. Automatic on push (GitHub Actions)**
Add repo secrets `FTP_HOST`, `FTP_USER`, `FTP_PASSWORD` (optional variable `FTP_REMOTE_DIR`).
Every push to `main` builds and uploads.

### Notes
- **Sub-folder:** set `VITE_BASE=/folder/` in `.env` before building.
- **HTTPS:** `.htaccess` forces HTTPS — turn on free Let's Encrypt/AutoSSL in cPanel first, or remove those two lines.
- **Contact form:** needs PHP (standard on cPanel). Edit `TO_EMAIL`/`FROM_EMAIL` in `public/api/contact.php`; create the `no-reply@` mailbox in cPanel for best deliverability. Without PHP the form falls back to opening the visitor's e-mail app.
- **Pricing:** hidden by default (`showPricing: false` in `site.js`) — prices in the Lovable source (3000 / 3500 lei) need confirming.
