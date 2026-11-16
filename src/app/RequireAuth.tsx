import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { getSession, homeFor, type Role } from '../lib/session'
import { SessionProvider } from './SessionContext'

interface RequireAuthProps {
  /** Roles que pueden entrar. Si el rol no está, se le envía a su propia zona. */
  roles: Role[]
  children: ReactNode
}

/**
 * Envía al acceso a quien no tenga sesión y a su zona a quien no tenga el rol adecuado (el
 * backend vuelve a comprobar los permisos en cada petición). Comparte el usuario con la zona.
 */
export function RequireAuth({ roles, children }: RequireAuthProps) {
  const session = getSession()
  if (!session) return <Navigate to="/acceso" replace />
  if (!roles.includes(session.user.role)) return <Navigate to={homeFor(session.user.role)} replace />
  return <SessionProvider user={session.user}>{children}</SessionProvider>
}
