import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearSession, updateSessionUser, type SessionUser } from '../lib/session'
import type { Tutor } from '../types'

interface SessionData {
  /** Usuario tal como lo devolvió el login. */
  user: SessionUser
  /** Id del cliente como número, que es como lo esperan los endpoints. */
  clientId: number
  /** Datos del usuario con la forma que usan las pantallas. */
  tutor: Tutor
  /** Actualiza los datos del usuario (p. ej. tras editar el perfil) en pantalla y en la sesión. */
  updateUser: (changes: Partial<SessionUser>) => void
  logout: () => void
}

const SessionContext = createContext<SessionData | null>(null)

/** Se monta dentro de RequireAuth, así que siempre hay un usuario con sesión. */
export function SessionProvider({ user: initialUser, children }: { user: SessionUser; children: ReactNode }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(initialUser)

  const value = useMemo<SessionData>(
    () => ({
      user,
      clientId: Number(user.idClient),
      tutor: { firstName: user.name, lastName: user.lastName, email: user.email },
      updateUser: (changes) => {
        const next = { ...user, ...changes }
        updateSessionUser(next)
        setUser(next)
      },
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
