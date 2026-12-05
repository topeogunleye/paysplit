import { describe, expect, it } from 'vitest'
import { formatMoney, formatSignedMoney, groupDigits, koboToInput, parseNairaToKobo, percentOf } from './money'

describe('parseNairaToKobo', () => {
  it.each([
    ['1,500,000', 150_000_000],
    ['₦600,000.50', 60_000_050],
    ['0.1', 10],
    ['0.07', 7],
    ['12.5', 1250],
    [' 100 ', 10_000],
  ])('%s -> %i kobo', (input, kobo) => expect(parseNairaToKobo(input)).toBe(kobo))

  it.each(['', 'abc', '1.234', '-5', '1..2', '1,2.3.4'])('rejects %j', (input) => expect(parseNairaToKobo(input)).toBeNull())

  it('avoids float error (0.1 + 0.2 style inputs)', () => {
    // parseFloat('1.15') * 100 === 114.99999999999999 — we must get 115
    expect(parseNairaToKobo('1.15')).toBe(115)
    expect(parseNairaToKobo('4.35')).toBe(435)
  })
})

describe('formatting', () => {
  it('formats kobo as naira with 2dp', () => {
    expect(formatMoney(60_000_000)).toBe('₦600,000.00')
    expect(formatMoney(5)).toBe('₦0.05')
    expect(formatMoney(null)).toBe('—')
  })
  it('signs amounts with a true minus', () => {
    expect(formatSignedMoney(10_000)).toBe('+₦100.00')
    expect(formatSignedMoney(-10_000)).toBe('−₦100.00')
  })
  it('round-trips through the editable form', () => {
    expect(koboToInput(150_000_050)).toBe('1500000.50')
    expect(koboToInput(150_000_000)).toBe('1500000')
    expect(parseNairaToKobo(koboToInput(123_456_789))).toBe(123_456_789)
  })
  it('groups digits while typing', () => {
    expect(groupDigits('1500000')).toBe('1,500,000')
    expect(groupDigits('1500000.5')).toBe('1,500,000.5')
    expect(groupDigits('1500000.567')).toBe('1,500,000.56')
    expect(groupDigits('00012')).toBe('12')
    expect(groupDigits('12a3')).toBe('123')
  })
})

describe('percentOf', () => {
  it('floors to the kobo', () => {
    expect(percentOf(60_000_000, 10)).toBe(6_000_000)
    expect(percentOf(333, 33.33)).toBe(110)
  })
})
