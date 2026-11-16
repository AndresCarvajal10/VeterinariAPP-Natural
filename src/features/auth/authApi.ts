import { ApiError, apiRequest, type ApiEnvelope } from '../../lib/api'
import { saveSession, type Session, type SessionUser } from '../../lib/session'

interface LoginResponse extends ApiEnvelope<SessionUser> {
  token: string
  /** Segundos de validez del token. */
  expiresIn: number
}

/** Cuerpo de POST /integrador/register (RegisterDTO del backend). */
export interface RegisterData {
  nombre: string
  apellido: string
  direccion: string
  telefono: string
  email: string
  username: string
  password: string
}

/**
 * Los usuarios creados desde la web usan su correo como username; se normaliza a minúsculas
 * porque el backend compara el username de forma exacta. Un username sin @ (personal creado
 * por el administrador) se envía tal cual.
 */
export const normalizeUsername = (value: string) => {
  const trimmed = value.trim()
  return trimmed.includes('@') ? trimmed.toLowerCase() : trimmed
}

export async function login(username: string, password: string, remember: boolean): Promise<Session> {
  const response = await apiRequest<LoginResponse>('/integrador/login', {
    method: 'POST',
    body: { username: normalizeUsername(username), password },
    auth: false,
  })
  // Un backend anterior a la autenticación con JWT responde sin token: no se puede continuar.
  if (!response.token || !response.expiresIn) {
    throw new ApiError(
      'El servidor no devolvió un token de sesión. Comprueba que el backend esté actualizado.',
      'NO_TOKEN',
    )
  }
  const session: Session = {
    token: response.token,
    expiresAt: Date.now() + response.expiresIn * 1000,
    user: response.responseObj,
  }
  saveSession(session, remember)
  return session
}

export async function register(data: RegisterData): Promise<void> {
  await apiRequest<ApiEnvelope<unknown>>('/integrador/register', {
    method: 'POST',
    body: { ...data, username: normalizeUsername(data.username) },
    auth: false,
  })
}
