// Booking rules in the browser — mirrors public/api/lib/rules.php so the calendar can show
// free times and prices instantly. The server checks everything again when a request is sent.
//
// All times are Chișinău wall-clock times ("2027-01-16T18:00"). To avoid the visitor's own
// time zone and daylight-saving jumps, they are turned into plain minute counts (as if UTC).

export const EVENT_TYPES = ['birthday', 'christening', 'anniversary', 'wedding', 'ceremony', 'corporate', 'private', 'other']

const pad = (n) => String(n).padStart(2, '0')

// "2027-01-16T18:00" | ("2027-01-16", "18:00") → minutes
export function toMin(date, hm) {
  const [d, t] = hm === undefined ? date.split('T') : [date, hm]
  const [y, mo, da] = d.split('-').map(Number)
  const [h, mi] = t.split(':').map(Number)
  return Date.UTC(y, mo - 1, da, h, mi) / 60000
}

export function fromMin(min) {
  const d = new Date(min * 60000)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

export const hmOf = (min) => fromMin(min).slice(11)
export const dateOf = (min) => fromMin(min).slice(0, 10)
export const addDays = (date, n) => dateOf(toMin(date, '00:00') + n * 1440)

const hm = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }

// Day bounds for a date, in minutes
export function dayBounds(rules, date) {
  const d0 = toMin(date, '00:00')
  const eveEndRaw = hm(rules.eveningEnd)
  return {
    open: d0 + hm(rules.dayOpen),
    dayLatestEnd: d0 + hm(rules.dayLatestEnd),
    eveStart: d0 + hm(rules.eveningStart),
    eveEnd: d0 + eveEndRaw + (eveEndRaw < hm(rules.eveningStart) ? 1440 : 0),
    latestEnd: d0 + 1440 + hm(rules.latestEnd)
  }
}

// busy: [{ start, busyUntil }] (minutes). A window [s, e) is free when it, plus cleaning
// after it, does not touch any existing booking (which carries its own cleaning time).
export function isFree(busy, rules, s, e) {
  const c = rules.cleaningMinutes
  return !busy.some((b) => s < b.busyUntil && b.start < e + c)
}

export function parseBusy(list) {
  return list.map((b) => ({ start: toMin(b.start), end: toMin(b.end), busyUntil: toMin(b.busyUntil) }))
}

// Possible start times of the day package on a date
export function dayStarts(rules, busy, date, now) {
  const b = dayBounds(rules, date)
  const out = []
  for (let s = b.open; s + rules.baseMinutes <= b.dayLatestEnd; s += rules.stepMinutes) {
    if (s > now && isFree(busy, rules, s, s + rules.baseMinutes)) out.push(s)
  }
  return out
}

// Evening: possible earlier starts (latest first is the normal 18:00)
export function eveningStarts(rules, busy, date, now) {
  const b = dayBounds(rules, date)
  const out = []
  if (b.eveStart <= now || !isFree(busy, rules, b.eveStart, b.eveEnd)) return out
  for (let s = b.eveStart; s >= b.open; s -= rules.stepMinutes) {
    if (s <= now || !isFree(busy, rules, s, b.eveEnd)) break
    out.unshift(s)
  }
  return out
}

// Possible end times for a chosen start (from the minimum up to the latest allowed)
export function endOptions(rules, busy, date, pkg, start) {
  const b = dayBounds(rules, date)
  const min = pkg === 'evening' ? Math.max(b.eveEnd, start + rules.baseMinutes) : start + rules.baseMinutes
  const out = []
  for (let e = min; e <= b.latestEnd; e += rules.stepMinutes) {
    if (!isFree(busy, rules, start, e)) break
    out.push(e)
  }
  return out
}

export function dayStatus(rules, busy, date, now, lastDate) {
  const b = dayBounds(rules, date)
  if (b.latestEnd <= now || date > lastDate) return 'off'
  const day = dayStarts(rules, busy, date, now).length > 0
  const eve = eveningStarts(rules, busy, date, now).length > 0
  return { day, eve, state: day && eve ? 'free' : day || eve ? 'partial' : 'full' }
}

export function price(rules, pkg, start, end, guests) {
  const p = rules.prices
  const base = pkg === 'evening' ? p.evening : pkg === 'day' ? p.day : 0 // custom: extra hours only
  const extraMinutes = Math.max(0, end - start - rules.baseMinutes)
  const extraPrice = Math.round((extraMinutes / 60) * p.extraHour)
  const extraGuests = Math.max(0, (guests || 0) - p.includedGuests)
  const guestsPrice = extraGuests * p.extraGuest
  const total = base + extraPrice + guestsPrice
  return { base, extraMinutes, extraPrice, extraGuests, guestsPrice, total, advance: Math.min(total, p.advance) }
}

export function formatMoney(n, lang) {
  return new Intl.NumberFormat(lang === 'en' ? 'en-GB' : lang === 'ru' ? 'ru-RU' : 'ro-RO').format(n) + ' lei'
}

export const INTL_LOCALE = { ro: 'ro-MD', ru: 'ru-RU', en: 'en-GB' }

export function formatDate(date, lang, opts = { weekday: 'long', day: 'numeric', month: 'long' }) {
  return new Intl.DateTimeFormat(INTL_LOCALE[lang] || 'ro-MD', { ...opts, timeZone: 'UTC' }).format(new Date(toMin(date, '12:00') * 60000))
}

export function formatHours(min, lang) {
  const h = Math.floor(min / 60)
  const m = min % 60
  const u = { ro: ['h', 'min'], ru: ['ч', 'мин'], en: ['h', 'min'] }[lang] || ['h', 'min']
  return [h ? `${h}${u[0]}` : '', m ? `${m}${u[1]}` : ''].filter(Boolean).join(' ') || '0'
}
