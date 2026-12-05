import { describe, expect, it } from 'vitest'
import { safeNext } from './safeNext'

describe('safeNext (open-redirect protection)', () => {
  it.each([
    ['/wallets/1', '/wallets/1'],
    ['/transactions?type=salary', '/transactions?type=salary'],
    [null, '/'],
    ['https://evil.example', '/'],
    ['//evil.example', '/'],
    ['/\\evil.example', '/'],
    ['javascript:alert(1)', '/'],
  ])('%s -> %s', (input, out) => expect(safeNext(input)).toBe(out))
})
