import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { getSession } from '../lib/session'
import { SessionProvider } from './SessionContext'

/** Envía al acceso a quien no tenga una sesión válida y comparte el usuario con la zona privada. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const session = getSession()
  if (!session) return <Navigate to="/acceso" replace />
  return <SessionProvider user={session.user}>{children}</SessionProvider>
}
