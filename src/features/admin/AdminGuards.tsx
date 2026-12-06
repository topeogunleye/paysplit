import { Navigate, Outlet, useLocation } from 'react-router'
import { useAdminSessionState } from '@/auth/adminSession'

export function RequireAdmin() {
  const { session, endReason } = useAdminSessionState()
  const location = useLocation()
  if (!session) {
    const params = new URLSearchParams()
    const next = location.pathname + location.search
    if (next !== '/admin') params.set('next', next)
    if (endReason === 'expired') params.set('reason', 'expired')
    const qs = params.toString()
    return <Navigate to={`/admin/login${qs ? `?${qs}` : ''}`} replace />
  }
  return <Outlet />
}

export function AdminPublicOnly() {
  const { session } = useAdminSessionState()
  if (session) return <Navigate to="/admin" replace />
  return <Outlet />
}
