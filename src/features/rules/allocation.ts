/**
 * Pure split-rule maths shared by the rule form and its tests.
 * All money in kobo; percentages up to 2 decimals (as the API accepts).
 */
import { formatMoney, parseNairaToKobo, percentOf, type Kobo } from '@/lib/money'
import type { RuleMethod } from '@/api/types'

export const PERCENT_RE = /^\d{1,3}(\.\d{1,2})?$/

/** Parse the form's raw value into the API value: kobo for fixed, percent number for percentage. */
export function parseRuleValue(method: RuleMethod, raw: string): { value: number } | { error: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { error: method === 'fixed' ? 'Enter an amount' : 'Enter a percentage' }
  if (method === 'fixed') {
    const kobo = parseNairaToKobo(trimmed)
    if (kobo == null) return { error: 'Enter a valid amount, e.g. 50,000' }
    if (kobo < 100) return { error: 'The amount must be at least ₦1.00' }
    return { value: kobo }
  }
  if (!PERCENT_RE.test(trimmed)) return { error: 'Use a number with up to 2 decimal places, e.g. 12.5' }
  const pct = Number(trimmed)
  if (pct <= 0) return { error: 'The percentage must be more than 0' }
  if (pct > 100) return { error: 'The percentage can’t be more than 100' }
  return { value: pct }
}

/** What a rule takes from a given salary, in kobo. */
export function ruleAmount(method: RuleMethod, value: number, salary: Kobo | null): Kobo | null {
  if (method === 'fixed') return value
  return salary == null ? null : percentOf(salary, value)
}

export interface AllocationCheck {
  /** kobo this rule would take (null when salary unknown and rule is a percentage) */
  amount: Kobo | null
  /** total of all active rules including this one */
  total: Kobo | null
  /** what stays in the salary account after all active rules */
  remaining: Kobo | null
  overBy: Kobo
  error?: string
}

/**
 * Would saving this rule over-allocate the salary?
 * @param otherActiveTotal kobo already allocated by *other* active rules
 * @param active whether this rule will be active (paused rules don't count)
 */
export function checkAllocation(opts: {
  salary: Kobo | null
  otherActiveTotal: Kobo
  method: RuleMethod
  value: number
  active: boolean
}): AllocationCheck {
  const { salary, otherActiveTotal, method, value, active } = opts
  const amount = ruleAmount(method, value, salary)
  if (salary == null) {
    return { amount, total: null, remaining: null, overBy: 0 }
  }
  const total = otherActiveTotal + (active && amount != null ? amount : 0)
  const remaining = salary - total
  if (remaining < 0) {
    const available = Math.max(salary - otherActiveTotal, 0)
    return {
      amount, total, remaining, overBy: -remaining,
      error: `This would allocate ${formatMoney(-remaining)} more than your salary. You have ${formatMoney(available)} left to allocate.`,
    }
  }
  return { amount, total, remaining, overBy: 0 }
}
