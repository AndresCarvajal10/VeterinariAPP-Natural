export type Role = 'ADMIN' | 'VETERINARIO' | 'CLIENTE'

/** Datos del usuario tal como los devuelve el backend (InfoUser). */
export interface SessionUser {
  idClient: string
  name: string
  lastName: string
  addres: string
  phone: string
  email: string
  username: string
  role: Role
}

export interface Session {
  token: string
  /** Momento de expiración en milisegundos (Date.now()). */
  expiresAt: number
  user: SessionUser
}

const KEY = 'vetalia.session'

function read(storage: Storage): Session | null {
  try {
    const raw = storage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

/** Sesión activa, o null si no hay o el token ya expiró. */
export function getSession(): Session | null {
  const session = read(localStorage) ?? read(sessionStorage)
  if (session && session.expiresAt <= Date.now()) {
    clearSession()
    return null
  }
  return session
}

/** Con "Recordarme" la sesión sobrevive al cierre del navegador; si no, solo dura la pestaña. */
export function saveSession(session: Session, remember: boolean) {
  clearSession()
  try {
    ;(remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(session))
  } catch {
    // Almacenamiento bloqueado (modo privado, etc.): la sesión no se conserva al recargar.
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY)
    sessionStorage.removeItem(KEY)
  } catch {
    // Sin acceso al almacenamiento: no hay nada que borrar.
  }
}
