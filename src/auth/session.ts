/**
 * Client session store.
 *
 * The API issues a bearer JWT (no refresh token, no httpOnly cookie option), so
 * the token has to live in JS. We keep the blast radius small:
 *  - "Remember me" off  -> sessionStorage (dies with the tab).
 *  - "Remember me" on   -> localStorage (the user explicitly asked to persist; 30-day token).
 *  - We honour the JWT `exp`: an expired token is never sent, and a timer signs the user
 *    out the moment it lapses.
 *  - Sign-out in one tab signs out every tab (storage event).
 *  - Nothing else sensitive (PII, KYC numbers) is ever persisted client-side.
 */
import { useSyncExternalStore } from 'react'

const KEY = 'paysplit.session'

export type EndReason = 'signed_out' | 'expired'

interface Session {
  token: string
  expiresAt: number // epoch ms
  persist: boolean
}

type State = { session: Session | null; endReason: EndReason | null }

let state: State = { session: load(), endReason: null }
const listeners = new Set<() => void>()
let expiryTimer: ReturnType<typeof setTimeout> | undefined

function decodeExp(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

function load(): Session | null {
  if (typeof window === 'undefined') return null
  const raw = sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY)
  if (!raw) return null
  try {
    const s = JSON.parse(raw) as Session
    if (!s.token || s.expiresAt <= Date.now()) {
      sessionStorage.removeItem(KEY)
      localStorage.removeItem(KEY)
      return null
    }
    return s
  } catch {
    return null
  }
}

function emit() {
  scheduleExpiry()
  listeners.forEach((l) => l())
}

function scheduleExpiry() {
  clearTimeout(expiryTimer)
  const s = state.session
  if (!s) return
  // setTimeout overflows past ~24.8 days; re-check periodically for long-lived tokens.
  const ms = Math.min(s.expiresAt - Date.now(), 2 ** 31 - 1)
  expiryTimer = setTimeout(() => {
    if (state.session && state.session.expiresAt <= Date.now()) endSession('expired')
    else scheduleExpiry()
  }, Math.max(ms, 0))
}

export function startSession(token: string, opts: { persist: boolean; expiresIn?: number }) {
  const expiresAt = decodeExp(token) ?? Date.now() + (opts.expiresIn ?? 86400) * 1000
  const session: Session = { token, expiresAt, persist: opts.persist }
  sessionStorage.removeItem(KEY)
  localStorage.removeItem(KEY)
  ;(opts.persist ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(session))
  state = { session, endReason: null }
  emit()
}

/** Swap the token (e.g. after a password change) keeping the persistence choice. */
export function replaceToken(token: string, expiresIn?: number) {
  startSession(token, { persist: state.session?.persist ?? false, expiresIn })
}

export function endSession(reason: EndReason = 'signed_out') {
  if (!state.session && state.endReason === reason) return
  sessionStorage.removeItem(KEY)
  localStorage.removeItem(KEY)
  state = { session: null, endReason: reason }
  emit()
}

export function getToken(): string | null {
  const s = state.session
  if (!s) return null
  if (s.expiresAt <= Date.now()) {
    endSession('expired')
    return null
  }
  return s.token
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const getSnapshot = () => state

export function useSessionState() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

// Cross-tab sign-out / sign-in.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    if (e.newValue === null && state.session?.persist) {
      state = { session: null, endReason: 'signed_out' }
      emit()
    } else if (e.newValue) {
      state = { session: load(), endReason: null }
      emit()
    }
  })
  scheduleExpiry()
}

export const hasSession = () => !!state.session
