import { useSyncExternalStore } from 'react'
import type { EndReason } from './session'

const KEY = 'paysplit.admin.session'

interface AdminSession {
  token: string
  expiresAt: number
  persist: boolean
}

type State = { session: AdminSession | null; endReason: EndReason | null }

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

function load(): AdminSession | null {
  if (typeof window === 'undefined') return null
  const raw = sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY)
  if (!raw) return null
  try {
    const s = JSON.parse(raw) as AdminSession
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

function scheduleExpiry() {
  clearTimeout(expiryTimer)
  const s = state.session
  if (!s) return
  const ms = Math.min(s.expiresAt - Date.now(), 2 ** 31 - 1)
  expiryTimer = setTimeout(() => {
    if (state.session && state.session.expiresAt <= Date.now()) endAdminSession('expired')
    else scheduleExpiry()
  }, Math.max(ms, 0))
}

function emit() {
  scheduleExpiry()
  listeners.forEach((l) => l())
}

export function startAdminSession(token: string, opts: { persist: boolean; expiresIn?: number }) {
  const expiresAt = decodeExp(token) ?? Date.now() + (opts.expiresIn ?? 86400) * 1000
  const session: AdminSession = { token, expiresAt, persist: opts.persist }
  sessionStorage.removeItem(KEY)
  localStorage.removeItem(KEY)
  ;(opts.persist ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(session))
  state = { session, endReason: null }
  emit()
}

export function replaceAdminToken(token: string, expiresIn?: number) {
  startAdminSession(token, { persist: state.session?.persist ?? false, expiresIn })
}

export function endAdminSession(reason: EndReason = 'signed_out') {
  if (!state.session && state.endReason === reason) return
  sessionStorage.removeItem(KEY)
  localStorage.removeItem(KEY)
  state = { session: null, endReason: reason }
  emit()
}

export function getAdminToken(): string | null {
  const s = state.session
  if (!s) return null
  if (s.expiresAt <= Date.now()) {
    endAdminSession('expired')
    return null
  }
  return s.token
}

const getSnapshot = () => state
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useAdminSessionState() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = { session: load(), endReason: state.session && !load() ? 'signed_out' : null }
      emit()
    }
  })
  scheduleExpiry()
}
