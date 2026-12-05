import { Navigate, Outlet, useLocation } from 'react-router'
import { useSessionState } from './session'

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
