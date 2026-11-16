import { services, vets } from './mock'

// Las mascotas se buscan con `petById` de useAppData(), porque ya vienen de la API.
export const serviceById = (id: string) => services.find((s) => s.id === id)!
export const vetById = (id: string) => vets.find((v) => v.id === id)!
