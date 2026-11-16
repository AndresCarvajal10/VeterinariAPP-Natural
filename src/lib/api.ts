import { clearSession, getSession } from './session'

/** Ruta a la que se envía al usuario cuando el backend rechaza su token (401). */
export const SESSION_EXPIRED_PATH = '/acceso?sesion=expirada'

/**
 * URL base del backend. Vacía en desarrollo (el proxy de Vite reenvía /integrador a :8080);
 * en producción se define con VITE_API_URL, por ejemplo https://api.vetalia.com
 */
const API_URL = import.meta.env.VITE_API_URL ?? ''

/** URL completa de un endpoint (para EventSource, que no pasa por apiRequest). */
export const apiUrl = (path: string) => `${API_URL}${path}`

const OK_CODE = '0000'
const GENERIC_ERROR = 'No pudimos completar la solicitud. Inténtalo de nuevo en unos minutos.'

/** Sobre común de todas las respuestas del backend. */
export interface ApiEnvelope<T> {
  responseCode: string
  responseDesc: string
  responseObj: T
}

export class ApiError extends Error {
  readonly code: string

  constructor(message: string, code: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

/** El backend envía el detalle del error en responseObj como texto o como lista de textos. */
function errorMessage(body: Partial<ApiEnvelope<unknown>>): string {
  const detail = body.responseObj
  if (typeof detail === 'string' && detail) return detail
  if (Array.isArray(detail) && detail.length) return detail.join(' ')
  return body.responseDesc || GENERIC_ERROR
}

/**
 * Llama al backend y devuelve el cuerpo completo si responseCode es "0000".
 * Los errores de negocio llegan con HTTP 200 y otro responseCode: se lanzan como ApiError.
 */
export async function apiRequest<T extends ApiEnvelope<unknown>>(
  path: string,
  options: {
    method?: string
    body?: unknown
    auth?: boolean
    query?: Record<string, string | number | boolean>
  } = {},
): Promise<T> {
  const query = options.query
    ? `?${new URLSearchParams(Object.entries(options.query).map(([k, v]) => [k, String(v)]))}`
    : ''

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = options.auth === false ? null : getSession()?.token
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}${query}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Revisa tu conexión.', 'NETWORK')
  }

  // Token vencido o inválido: se cierra la sesión y se vuelve al acceso con un aviso.
  if (response.status === 401 && token) {
    clearSession()
    window.location.replace(SESSION_EXPIRED_PATH)
    throw new ApiError('Tu sesión ha caducado. Vuelve a iniciar sesión.', '6618')
  }

  let body: Partial<T>
  try {
    body = (await response.json()) as Partial<T>
  } catch {
    // Sin JSON y con 5xx: normalmente el backend está apagado y responde el proxy de Vite.
    const message =
      response.status >= 500 ? 'El servidor no está disponible en este momento.' : GENERIC_ERROR
    throw new ApiError(message, String(response.status))
  }

  if (!response.ok || body.responseCode !== OK_CODE) {
    throw new ApiError(errorMessage(body), body.responseCode ?? String(response.status))
  }
  return body as T
}
