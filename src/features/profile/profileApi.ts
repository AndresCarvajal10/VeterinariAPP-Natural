import { apiRequest, type ApiEnvelope } from '../../lib/api'

/** Propietario tal como lo devuelve el backend (ClientInfo). */
export interface Profile {
  clienteId: number
  nombre: string
  apellido: string
  direccion: string
  telefono: string
  email: string
  username: string
  /** YYYY-MM-DD (puede venir con hora). */
  fechaRegistro: string | null
  activo: boolean | null
}

/** Campos editables (ClientUpdateDTO). El username y la contraseña no se cambian aquí. */
export type ProfileInput = Pick<Profile, 'nombre' | 'apellido' | 'direccion' | 'telefono' | 'email'>

export async function getProfile(clientId: number): Promise<Profile> {
  const res = await apiRequest<ApiEnvelope<Profile>>(`/integrador/clients/${clientId}`)
  return res.responseObj
}

/** Cambia la contraseña del propio usuario (cualquier rol). */
export async function changePassword(
  clientId: number,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await apiRequest<ApiEnvelope<unknown>>(`/integrador/clients/${clientId}/password`, {
    method: 'PUT',
    body: { passwordActual: currentPassword, passwordNueva: newPassword },
  })
}

export async function updateProfile(clientId: number, input: ProfileInput): Promise<Profile> {
  const res = await apiRequest<ApiEnvelope<Profile>>(`/integrador/clients/${clientId}`, {
    method: 'PUT',
    body: input,
  })
  return res.responseObj
}
