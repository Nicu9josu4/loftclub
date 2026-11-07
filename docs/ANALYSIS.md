# LoftClub — business & site analysis (Nov 2026)

Sources: Instagram [@loftclub.md](https://www.instagram.com/loftclub.md/), Lovable prototype
[bespoke-venue-pro.lovable.app](https://bespoke-venue-pro.lovable.app/). The Lovable editor itself
requires a login, so the published build (texts, i18n dictionaries, assets) was used.

## The business

| | |
|---|---|
| What | Private event venue rented by the slot — the whole space is yours, no strangers |
| Where | Str. Cuza Vodă 30/1, Chișinău (central) |
| Size | 150 m², two zones of 75 m² each |
| Loft zone | Dark interior, RGB + laser lights, karaoke/Smart TV, balloon & photo wall — evening parties (25 seated / 40 standing) |
| Panoramic zone | Floor-to-ceiling windows, long table for 20 — daytime: christenings, brunches (20 seated / 30 standing) |
| Capacity | 50+ for a full buyout |
| Services | Bring-your-own catering/bar or partner catering; outside DJ/decor/photographers welcome |
| Pricing (prototype) | Panoramic Day 11–17h: 3000 lei · Loft Night 18–23h: 3500 lei · Full venue: quote · +400 lei/extra hour |
| Contact | +373 68 886 345 · events@loftclub.md · Telegram t.me/loftclubmd |

## Instagram (@loftclub.md)

- **~13.5K followers, 110 posts, follows 16** — strong local audience for a single venue.
- Profile title: *ZI DE NAȘTERE | EVENIMENTE | CHIȘINĂU* — positioning is birthdays first.
- Bio lists: **Aniversări • Cumetrii • Petreceri • Evenimente corporate** and **Sală de cinema privată 🍿**.
- Booking path: DM or phone **068886345**; Telegram link in bio.
- Story highlights: Recenzii, Pregătiri, Zile de naștere, Cumetrii, Corporative, Location.
- Content: almost daily Reels (several per day in early Nov 2026) — set-ups, tables, decor, guests; plus event
  posters like a public **Cinema Night** (15 Sep 2026).
- Language: Romanian first.

## Gaps between Instagram and the Lovable prototype

| Instagram says | Prototype | Done in the Vue site |
|---|---|---|
| Private cinema hall | missing | New **Cinema** section + event type |
| Corporate events | missing | Added to event types |
| Telegram / Instagram booking | no social links | Links in contact, footer, schema.org |
| Romanian is primary | EN default | **RO default**, EN switch, remembered per visitor |
| Booking by phone/DM | Cal.com + phone | Kept Cal.com + phone, added a real contact form (PHP mail) |
| — | Pricing section built but hidden | Kept, behind `showPricing` flag until prices are confirmed |
| — | Buttons "Floor plan / Spec sheet / Brochure" link to `#` | Removed until real files exist |

## Recommendations

1. **Russian locale** — a large part of Chișinău's audience is Russian-speaking; add `ru.json`.
2. **Embed Instagram Reels** in the gallery — that's where the freshest content is.
3. **Confirm and show prices** — clear pricing cuts down "how much?" DMs.
4. **Real photos per event type** (birthday / christening / corporate / cinema) from the Highlights.
5. **Google Business Profile + reviews** to back the on-site reviews (currently from the prototype — verify they are real).
6. Get **SSL** on the host before launch (`.htaccess` already forces HTTPS).
