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
