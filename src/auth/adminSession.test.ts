import { beforeEach, describe, expect, it } from 'vitest'
import {
  endAdminSession,
  getAdminToken,
  replaceAdminToken,
  startAdminSession,
} from './adminSession'

function fakeJwt(expSecondsFromNow: number) {
  const payload = btoa(JSON.stringify({ sub: 'admin-1', exp: Math.floor(Date.now() / 1000) + expSecondsFromNow }))
  return `h.${payload}.s`
}

beforeEach(() => {
  endAdminSession('signed_out')
  sessionStorage.clear()
  localStorage.clear()
})

describe('admin session store', () => {
  it('keeps short sessions in sessionStorage and remembered ones in localStorage', () => {
    startAdminSession(fakeJwt(600), { persist: false })
    expect(sessionStorage.getItem('paysplit.admin.session')).toBeTruthy()
    expect(localStorage.getItem('paysplit.admin.session')).toBeNull()

    startAdminSession(fakeJwt(600), { persist: true })
    expect(localStorage.getItem('paysplit.admin.session')).toBeTruthy()
    expect(sessionStorage.getItem('paysplit.admin.session')).toBeNull()
  })

  it('replaces token while preserving persistence', () => {
    startAdminSession(fakeJwt(600), { persist: true })
    const nextToken = fakeJwt(1200)
    replaceAdminToken(nextToken)
    expect(getAdminToken()).toBe(nextToken)
    expect(localStorage.getItem('paysplit.admin.session')).toContain(nextToken)
  })

  it('returns null once expired and clears storage', () => {
    startAdminSession(fakeJwt(-10), { persist: true })
    expect(getAdminToken()).toBeNull()
    expect(localStorage.getItem('paysplit.admin.session')).toBeNull()
  })

  it('clears both storage scopes on endAdminSession', () => {
    startAdminSession(fakeJwt(600), { persist: false })
    endAdminSession('signed_out')
    expect(getAdminToken()).toBeNull()
    expect(sessionStorage.getItem('paysplit.admin.session')).toBeNull()
  })
})
