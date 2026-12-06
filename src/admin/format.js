import { lang } from './i18n'

const LOC = { ro: 'ro-MD', ru: 'ru-RU', en: 'en-GB' }

// "2027-01-16T18:00" (Chișinău time) → Date shown as-is (treated as UTC so the browser's zone does not shift it)
const asDate = (s) => new Date(s + ':00Z')

export function fmtDate(s, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
  return s ? new Intl.DateTimeFormat(LOC[lang.value], { ...opts, timeZone: 'UTC' }).format(asDate(s)) : ''
}

export const fmtTime = (s) => (s ? s.slice(11, 16) : '')

export function fmtRange(b) {
  const next = b.ends_at.slice(0, 10) !== b.starts_at.slice(0, 10)
  return `${fmtTime(b.starts_at)}–${fmtTime(b.ends_at)}${next ? ' (+1)' : ''}`
}

export function money(n) {
  return new Intl.NumberFormat(LOC[lang.value]).format(n || 0) + ' lei'
}

export function hours(min) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return [h ? `${h}h` : '', m ? `${m}min` : ''].filter(Boolean).join(' ') || '0'
}

export function daysUntil(s) {
  return Math.floor((asDate(s) - Date.now()) / 86400000)
}

export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)
