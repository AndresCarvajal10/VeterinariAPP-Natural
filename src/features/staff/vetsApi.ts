import { apiRequest, type ApiEnvelope } from '../../lib/api'

/** Veterinario con su usuario de acceso (solo ADMIN). `medicoId` es el id que usan las citas. */
export interface StaffVet {
  medicoId: number
  personalId: number
  clienteId: number
  nombre: string
  apellido: string
  username: string
  email: string
  telefono: string | null
  direccion: string | null
  activo: boolean | null
}

/** Datos editables (PUT): el usuario y la contraseña no se cambian aquí. */
export interface VetInput {
  nombre: string
  apellido: string
  telefono: string
  direccion: string
  email: string
}

/** Alta (POST): además, usuario y contraseña inicial. */
export interface NewVetInput extends VetInput {
  username: string
  password: string
}

const toBody = (input: VetInput) => ({
  nombre: input.nombre.trim(),
  apellido: input.apellido.trim(),
  telefono: input.telefono.trim(),
  direccion: input.direccion.trim() || null,
  email: input.email.trim().toLowerCase(),
})

export async function listStaffVets(includeInactive: boolean): Promise<StaffVet[]> {
  const res = await apiRequest<ApiEnvelope<StaffVet[] | null>>('/integrador/veterinarians', {
    query: { includeInactive },
  })
  return res.responseObj ?? []
}

export async function createVet(input: NewVetInput): Promise<StaffVet> {
  const res = await apiRequest<ApiEnvelope<StaffVet>>('/integrador/veterinarians', {
    method: 'POST',
    body: { ...toBody(input), username: input.username.trim(), password: input.password },
  })
  return res.responseObj
}

export async function updateVet(medicoId: number, input: VetInput): Promise<StaffVet> {
  const res = await apiRequest<ApiEnvelope<StaffVet>>(`/integrador/veterinarians/${medicoId}`, {
    method: 'PUT',
    body: toBody(input),
  })
  return res.responseObj
}

export async function setVetActive(medicoId: number, active: boolean): Promise<StaffVet> {
  const res = await apiRequest<ApiEnvelope<StaffVet>>(`/integrador/veterinarians/${medicoId}/status`, {
    method: 'PATCH',
    body: { activo: active },
  })
  return res.responseObj
}

export const vetName = (v: Pick<StaffVet, 'nombre' | 'apellido'>) => `${v.nombre} ${v.apellido}`.trim()

/**
 * Contraseña inicial aleatoria de 12 caracteres con mayúscula, minúscula y número, sin los
 * caracteres que se confunden al dictarla (0, O, 1, l, I).
 */
export function generatePassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const lower = 'abcdefghijkmnopqrstuvwxyz'
  const digits = '23456789'
  const all = upper + lower + digits
  const pick = (set: string) => set[crypto.getRandomValues(new Uint32Array(1))[0] % set.length]
  const chars = [pick(upper), pick(lower), pick(digits), ...Array.from({ length: 9 }, () => pick(all))]
  // Mezcla para que la mayúscula, la minúscula y el número no queden siempre al principio.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}
