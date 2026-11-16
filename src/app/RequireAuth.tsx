import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { getSession } from '../lib/session'

/** Envía al acceso a quien no tenga una sesión válida. */
export function RequireAuth({ children }: { children: ReactNode }) {
  return getSession() ? children : <Navigate to="/acceso" replace />
}
