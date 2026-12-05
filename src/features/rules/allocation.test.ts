import { describe, expect, it } from 'vitest'
import { checkAllocation, parseRuleValue, ruleAmount } from './allocation'

const SALARY = 60_000_000 // ₦600,000

describe('parseRuleValue', () => {
  it('parses fixed naira into integer kobo', () => {
    expect(parseRuleValue('fixed', '100,000')).toEqual({ value: 10_000_000 })
    expect(parseRuleValue('fixed', '1.10')).toEqual({ value: 110 })
  })
  it('rejects amounts below ₦1 and garbage', () => {
    expect(parseRuleValue('fixed', '0.5')).toHaveProperty('error')
    expect(parseRuleValue('fixed', '12.345')).toHaveProperty('error')
    expect(parseRuleValue('fixed', 'abc')).toHaveProperty('error')
    expect(parseRuleValue('fixed', '')).toHaveProperty('error')
  })
  it('accepts percentages with up to 2 decimals in (0, 100]', () => {
    expect(parseRuleValue('percentage', '12.5')).toEqual({ value: 12.5 })
    expect(parseRuleValue('percentage', '100')).toEqual({ value: 100 })
    expect(parseRuleValue('percentage', '0')).toHaveProperty('error')
    expect(parseRuleValue('percentage', '100.01')).toHaveProperty('error')
    expect(parseRuleValue('percentage', '1.234')).toHaveProperty('error')
  })
})

describe('ruleAmount', () => {
  it('computes percentage of salary in kobo without float drift', () => {
    expect(ruleAmount('percentage', 10, SALARY)).toBe(6_000_000)
    expect(ruleAmount('percentage', 16.67, SALARY)).toBe(10_002_000)
    // 33.33% of ₦1,000.01 floors to the kobo, never rounds up
    expect(ruleAmount('percentage', 33.33, 100_001)).toBe(33_330)
  })
  it('is unknown for percentage rules without a salary', () => {
    expect(ruleAmount('percentage', 10, null)).toBeNull()
  })
})

describe('checkAllocation — the brief’s example', () => {
  // 10% + ₦100,000 + ₦50,000 + ₦200,000 of ₦600,000
  it('allows the example split and reports the remainder', () => {
    const others = 6_000_000 + 10_000_000 + 5_000_000
    const r = checkAllocation({ salary: SALARY, otherActiveTotal: others, method: 'fixed', value: 20_000_000, active: true })
    expect(r.error).toBeUndefined()
    expect(r.remaining).toBe(19_000_000) // ₦190,000 stays
  })

  it('blocks over-allocation with a helpful message', () => {
    const r = checkAllocation({ salary: SALARY, otherActiveTotal: 50_000_000, method: 'fixed', value: 20_000_000, active: true })
    expect(r.overBy).toBe(10_000_000)
    expect(r.error).toMatch(/₦100,000\.00 more than your salary/)
    expect(r.error).toMatch(/₦100,000\.00 left to allocate/)
  })

  it('allows exactly 100%', () => {
    const r = checkAllocation({ salary: SALARY, otherActiveTotal: 54_000_000, method: 'percentage', value: 10, active: true })
    expect(r.error).toBeUndefined()
    expect(r.remaining).toBe(0)
  })

  it('ignores paused rules', () => {
    const r = checkAllocation({ salary: SALARY, otherActiveTotal: 59_000_000, method: 'fixed', value: 50_000_000, active: false })
    expect(r.error).toBeUndefined()
  })
})
