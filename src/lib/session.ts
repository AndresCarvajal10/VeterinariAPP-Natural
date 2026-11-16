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
  /** true si entró con una contraseña temporal de la clínica: debe elegir una nueva. */
  cambiarPassword?: boolean
}

/** Personal de la clínica (veterinario o administrador): usa la zona /personal. */
export const isStaff = (role: Role | undefined) => role === 'VETERINARIO' || role === 'ADMIN'

/** Página para cambiar la contraseña (obligatoria si el usuario tiene `cambiarPassword`). */
export const CHANGE_PASSWORD_PATH = '/cambiar-contrasena'

/** Página de inicio de cada rol tras iniciar sesión. */
export const homeFor = (role: Role | undefined) => (isStaff(role) ? '/personal/agenda' : '/inicio')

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

/** Actualiza los datos del usuario guardados en la sesión, en el mismo almacenamiento. */
export function updateSessionUser(user: SessionUser) {
  try {
    for (const storage of [localStorage, sessionStorage]) {
      const session = read(storage)
      if (session) storage.setItem(KEY, JSON.stringify({ ...session, user }))
    }
  } catch {
    // Sin almacenamiento disponible: el cambio solo dura esta visita.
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
