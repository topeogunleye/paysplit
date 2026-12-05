/**
 * Money helpers. The API speaks integer minor units (kobo). We never do
 * arithmetic on floating-point naira: user input is parsed as a string
 * straight into kobo, and display formatting goes through Intl.
 */
export type Kobo = number

const formatters = new Map<string, Intl.NumberFormat>()

function formatter(currency: string, compact: boolean) {
  const key = `${currency}:${compact}`
  let f = formatters.get(key)
  if (!f) {
    f = new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      ...(compact
        ? { notation: 'compact', maximumFractionDigits: 1 }
        : { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    })
    formatters.set(key, f)
  }
  return f
}

/** 150000050 -> "₦1,500,000.50" */
export function formatMoney(kobo: Kobo | null | undefined, currency = 'NGN', opts: { compact?: boolean } = {}) {
  if (kobo == null || !Number.isFinite(kobo)) return '—'
  // Division by 100 is display-only; Intl rounds to 2dp so no drift reaches the user.
  return formatter(currency, !!opts.compact).format(kobo / 100)
}

/** Signed display, e.g. "+₦600,000.00" / "−₦100,000.00" (true minus sign for screen readers). */
export function formatSignedMoney(kobo: Kobo, currency = 'NGN') {
  const abs = formatMoney(Math.abs(kobo), currency)
  if (kobo > 0) return `+${abs}`
  if (kobo < 0) return `−${abs}`
  return abs
}

const AMOUNT_RE = /^\d+(\.\d{0,2})?$/

/**
 * Parse a user-typed naira amount into kobo without touching floats.
 * Accepts thousands separators and an optional "₦". Returns null when invalid.
 *   "1,500,000"   -> 150000000
 *   "12.5"        -> 1250
 *   "0.1"         -> 10
 */
export function parseNairaToKobo(input: string): Kobo | null {
  const cleaned = input.replace(/[₦,\s]/g, '')
  if (!cleaned || !AMOUNT_RE.test(cleaned)) return null
  const [whole, frac = ''] = cleaned.split('.')
  const kobo = Number(whole) * 100 + Number(frac.padEnd(2, '0'))
  return Number.isSafeInteger(kobo) ? kobo : null
}

/** kobo -> plain editable string, e.g. 150000050 -> "1500000.50", 150000000 -> "1500000" */
export function koboToInput(kobo: Kobo | null | undefined): string {
  if (kobo == null) return ''
  const whole = Math.trunc(kobo / 100)
  const frac = Math.abs(kobo % 100)
  return frac ? `${whole}.${String(frac).padStart(2, '0')}` : String(whole)
}

/** Live-format an amount field as the user types: "1500000.5" -> "1,500,000.5" */
export function groupDigits(input: string): string {
  const cleaned = input.replace(/[^\d.]/g, '')
  const [whole, ...rest] = cleaned.split('.')
  const grouped = whole.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return rest.length ? `${grouped}.${rest.join('').slice(0, 2)}` : grouped
}

/**
 * Amount a percentage rule takes from a salary, in kobo. Mirrors the server:
 * percent has up to 2 decimals, so we scale to basis-points-of-a-percent to stay integral.
 * Rounds half down to the kobo (never allocates more than the percentage).
 */
export function percentOf(salaryKobo: Kobo, percent: number): Kobo {
  const hundredths = Math.round(percent * 100) // 12.5% -> 1250
  return Math.floor((salaryKobo * hundredths) / 10000)
}
