const dateFmt = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
const dateTimeFmt = new Intl.DateTimeFormat('en-NG', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
})
const monthFmt = new Intl.DateTimeFormat('en-NG', { month: 'short' })

/** Dates like "2026-12-28" are calendar days: parse them as local, not UTC midnight. */
function toDate(value: string | Date) {
  if (value instanceof Date) return value
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  return new Date(value)
}

export const formatDate = (v: string | Date | null | undefined) => (v ? dateFmt.format(toDate(v)) : '—')
export const formatDateTime = (v: string | Date | null | undefined) => (v ? dateTimeFmt.format(toDate(v)) : '—')
/** "2026-04" -> "Apr" */
export const formatPeriod = (period: string) => monthFmt.format(toDate(`${period}-01`))

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
export function formatRelative(v: string, now = Date.now()) {
  const diff = (new Date(v).getTime() - now) / 1000
  const abs = Math.abs(diff)
  if (abs < 60) return 'just now'
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), 'day')
  return formatDate(v)
}

/** Whole days from today to a calendar date (negative if past). */
export function daysUntil(isoDate: string, today = new Date()) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((toDate(isoDate).getTime() - start.getTime()) / 86400000)
}

export function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

export const initials = (first?: string | null, last?: string | null) =>
  `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase() || '?'

/** Collapse provider whitespace quirks ("Ahamad  Musa"). */
export const cleanName = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim()
