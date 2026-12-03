import type { Role } from '@volunteer-hours/shared'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { homeFor, useAuth } from '../../features/auth/AuthProvider.tsx'
import { PageLoader } from '../ui/States.tsx'

/**
 * Route guard for a better UX only. Real access control is done by the server
 * (every endpoint checks the token and role).
 */
export function RequireRole({ role, approved, children }: { role: Role; approved?: boolean; children: ReactNode }) {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <PageLoader />
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  if (user.role !== role) return <Navigate to={homeFor(user)} replace />
  if (approved && user.organizationStatus !== 'APPROVED') return <Navigate to="/org/status" replace />
  return children
}
