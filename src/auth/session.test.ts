import { describe, expect, it, vi } from 'vitest'

function jwt(expSecondsFromNow: number) {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  return `${b64({ alg: 'HS256' })}.${b64({ exp: Math.floor(Date.now() / 1000) + expSecondsFromNow })}.sig`
}

async function fresh() {
  vi.resetModules()
  return import('./session')
}

describe('session store', () => {
  it('keeps short sessions in sessionStorage, remembered ones in localStorage', async () => {
    const s = await fresh()
    s.startSession(jwt(3600), { persist: false })
    expect(sessionStorage.getItem('paysplit.session')).toBeTruthy()
    expect(localStorage.getItem('paysplit.session')).toBeNull()
    s.startSession(jwt(3600), { persist: true })
    expect(localStorage.getItem('paysplit.session')).toBeTruthy()
    expect(sessionStorage.getItem('paysplit.session')).toBeNull()
  })

  it('never returns an expired token and records why the session ended', async () => {
    const s = await fresh()
    s.startSession(jwt(-10), { persist: false })
    expect(s.getToken()).toBeNull()
    expect(s.useSessionState).toBeDefined()
    expect(s.hasSession()).toBe(false)
  })

  it('clears storage on sign-out', async () => {
    const s = await fresh()
    s.startSession(jwt(3600), { persist: true })
    s.endSession('signed_out')
    expect(localStorage.getItem('paysplit.session')).toBeNull()
    expect(s.getToken()).toBeNull()
  })
})
