import { apiRequest, type ApiEnvelope } from '../../lib/api'
import type { Profile } from '../profile/profileApi'

/** Propietario (cliente) tal como lo devuelve /clients (ClientInfo). */
export type Client = Profile

/**
 * Busca propietarios (solo personal). `query` busca en nombre completo, usuario o email; vacío
 * devuelve todos. Por defecto solo los activos.
 */
export async function searchClients(query: string, includeInactive = false): Promise<Client[]> {
  const res = await apiRequest<ApiEnvelope<Client[] | null>>('/integrador/clients', {
    query: { includeInactive, ...(query.trim() ? { q: query.trim() } : {}) },
  })
  return res.responseObj ?? []
}

/** Datos para registrar un propietario desde la clínica (sin contraseña: la genera el sistema). */
export interface NewClientInput {
  nombre: string
  apellido: string
  direccion: string
  telefono: string
  email: string
  username: string
}

/** Respuesta de alta y de restablecimiento: la contraseña temporal solo llega esta vez. */
export interface TempPasswordResult {
  client: Client
  tempPassword: string
}

interface ApiTempPassword {
  cliente: Client
  passwordTemporal: string
}

const toTempPassword = (r: ApiTempPassword): TempPasswordResult => ({
  client: r.cliente,
  tempPassword: r.passwordTemporal,
})

/** Registra un propietario (personal). Usuario o email repetido → error 9994. */
export async function createClient(input: NewClientInput): Promise<TempPasswordResult> {
  const res = await apiRequest<ApiEnvelope<ApiTempPassword>>('/integrador/clients', {
    method: 'POST',
    body: { ...input, direccion: input.direccion.trim() || null },
  })
  return toTempPassword(res.responseObj)
}

/** Da una contraseña temporal nueva a un propietario que olvidó la suya (personal). */
export async function resetClientPassword(clientId: number): Promise<TempPasswordResult> {
  const res = await apiRequest<ApiEnvelope<ApiTempPassword>>(
    `/integrador/clients/${clientId}/password/reset`,
    { method: 'POST' },
  )
  return toTempPassword(res.responseObj)
}

/** Activa o inactiva un propietario (solo ADMIN; no puede inactivar al personal ni a sí mismo). */
export async function setClientActive(clientId: number, active: boolean): Promise<Client> {
  const res = await apiRequest<ApiEnvelope<Client>>(`/integrador/clients/${clientId}/status`, {
    method: 'PATCH',
    body: { activo: active },
  })
  return res.responseObj
}

export const clientName =(c: Pick<Client, 'nombre' | 'apellido'>) =>
  `${c.nombre} ${c.apellido}`.trim()
