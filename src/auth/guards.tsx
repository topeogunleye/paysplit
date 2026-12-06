import { lazy, Suspense } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { useSessionState } from './session'

const LandingPage = lazy(() => import('@/features/auth/LandingPage'))

/** Root entry: shows Landing Page when signed out, or Dashboard shell when signed in. */
export function RootEntry() {
  const { session } = useSessionState()
  if (!session) {
    return (
      <Suspense fallback={<div className="bg-hero-dark min-h-dvh" />}>
        <LandingPage />
      </Suspense>
    )
  }
  return <AppShell />
}

/** Only for signed-in users; remembers where they were going. */
export function RequireAuth() {
  const { session, endReason } = useSessionState()
  const location = useLocation()
  if (!session) {
    const next = location.pathname + location.search
    const params = new URLSearchParams()
    if (next !== '/') params.set('next', next)
    if (endReason === 'expired') params.set('reason', 'expired')
    const qs = params.toString()
    return <Navigate to={`/login${qs ? `?${qs}` : ''}`} replace />
  }
  return <Outlet />
}

/** Auth pages bounce signed-in users to the app. */
export function PublicOnly() {
  const { session } = useSessionState()
  if (session) return <Navigate to="/" replace />
  return <Outlet />
}
