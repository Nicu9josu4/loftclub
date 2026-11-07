# LoftClub — loftclub.md

Website for **LoftClub**, a private 150 m² event venue in Chișinău (Str. Cuza Vodă 30/1).
Vue 3 + Vite, ported from the Lovable prototype (`bespoke-venue-pro.lovable.app`).
Builds to plain static files, so it runs on any Moldovan shared host (cPanel/Apache).

Business analysis (Instagram + Lovable prototype): [docs/ANALYSIS.md](docs/ANALYSIS.md)

## Project structure

```
├─ index.html                 # Vite entry, SEO meta + schema.org EventVenue
├─ public/                    # copied as-is into dist/
│  ├─ .htaccess               # HTTPS, SPA routing, gzip, caching (Apache)
│  ├─ api/contact.php         # contact form → e-mail (PHP mail())
│  ├─ favicon.png
│  └─ robots.txt
├─ src/
│  ├─ main.js / App.vue
│  ├─ router/index.js         # vue-router (history mode)
│  ├─ config/site.js          # phone, e-mail, address, socials, Cal.com, flags
│  ├─ i18n/                   # RO (default) + EN, flat keys from Lovable
│  ├─ composables/useReveal.js
│  ├─ assets/{images,styles}
│  ├─ components/             # one file per page section
│  └─ views/                  # HomeView, NotFoundView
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
