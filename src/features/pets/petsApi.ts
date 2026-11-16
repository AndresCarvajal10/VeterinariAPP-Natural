import { ApiError, apiRequest, type ApiEnvelope } from '../../lib/api'
import type { Pet } from '../../types'

const NO_PETS_MESSAGE = 'El usuario no tiene mascotas registradas'

/** Mascota tal como la devuelve el backend (InfoMascota). */
interface ApiPet {
  idMascota: number
  codigo: string
  nombreMascota: string
  tipoRaza: string
  edad: number
  genero: string
  razaId: number
  clienteId: number
  activo: boolean | null
}

interface ApiSelectors {
  selectorRazas: { idRaza: number; tipoRaza: string }[] | null
}

export interface Breed {
  id: number
  name: string
}

/** Datos editables de una mascota. */
export interface PetInput {
  name: string
  ageYears: number
  gender: string
  breedId: number
}

/** Valores de género que ofrece el formulario (los del ejemplo de la API). */
export const GENDERS = ['Macho', 'Hembra']

export const formatAge = (years: number) =>
  years < 1 ? 'Menos de 1 año' : years === 1 ? '1 año' : `${years} años`

const toPet = (p: ApiPet): Pet => ({
  id: String(p.idMascota),
  name: p.nombreMascota,
  breed: p.tipoRaza,
  age: formatAge(p.edad),
  ageYears: p.edad,
  gender: p.genero,
  breedId: p.razaId,
  // Las filas anteriores a CIT-02 pueden no tener el campo: se consideran activas.
  active: p.activo !== false,
})

const toBody = (input: PetInput) => ({
  nombre: input.name.trim(),
  edad: input.ageYears,
  genero: input.gender,
  razaId: input.breedId,
})

/** Todas las mascotas del cliente, también las inactivas (se filtran en la interfaz). */
export async function listPets(clientId: number): Promise<Pet[]> {
  try {
    const res = await apiRequest<ApiEnvelope<ApiPet[] | null>>('/integrador/pets/getListPets', {
      query: { idClient: clientId, includeInactive: true },
    })
    return (res.responseObj ?? []).map(toPet)
  } catch (error) {
    // El backend responde con error, no con una lista vacía, cuando el cliente no tiene mascotas.
    if (error instanceof ApiError && error.message === NO_PETS_MESSAGE) return []
    throw error
  }
}

export async function addPet(clientId: number, input: PetInput): Promise<void> {
  await apiRequest<ApiEnvelope<boolean>>('/integrador/pets/Addpets', {
    method: 'POST',
    body: { idCliente: clientId, ...toBody(input) },
  })
}

export async function updatePet(petId: string, input: PetInput): Promise<Pet> {
  const res = await apiRequest<ApiEnvelope<ApiPet>>(`/integrador/pets/${petId}`, {
    method: 'PUT',
    body: toBody(input),
  })
  return toPet(res.responseObj)
}

export async function setPetActive(petId: string, active: boolean): Promise<Pet> {
  const res = await apiRequest<ApiEnvelope<ApiPet>>(`/integrador/pets/${petId}/status`, {
    method: 'PATCH',
    body: { activo: active },
  })
  return toPet(res.responseObj)
}

export async function listBreeds(clientId: number): Promise<Breed[]> {
  const res = await apiRequest<ApiEnvelope<ApiSelectors>>('/integrador/selectors/All', {
    query: { idClient: clientId },
  })
  return (res.responseObj.selectorRazas ?? [])
    .map((r) => ({ id: r.idRaza, name: r.tipoRaza }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
}
