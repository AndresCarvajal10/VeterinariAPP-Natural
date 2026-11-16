import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearSession, type SessionUser } from '../lib/session'
import type { Tutor } from '../types'

interface SessionData {
  /** Usuario tal como lo devolvió el login. */
  user: SessionUser
  /** Id del cliente como número, que es como lo esperan los endpoints. */
  clientId: number
  /** Datos del usuario con la forma que usan las pantallas. */
  tutor: Tutor
  logout: () => void
}

const SessionContext = createContext<SessionData | null>(null)

/** Se monta dentro de RequireAuth, así que siempre hay un usuario con sesión. */
export function SessionProvider({ user, children }: { user: SessionUser; children: ReactNode }) {
  const navigate = useNavigate()

  const value = useMemo<SessionData>(
    () => ({
      user,
      clientId: Number(user.idClient),
      tutor: { firstName: user.name, lastName: user.lastName, email: user.email },
      logout: () => {
        clearSession()
        navigate('/acceso', { replace: true })
      },
    }),
    [user, navigate],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession debe usarse dentro de SessionProvider')
  return ctx
}
