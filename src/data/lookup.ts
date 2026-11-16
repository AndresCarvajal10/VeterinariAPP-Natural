import { pets, services, vets } from './mock'

export const petById = (id: string) => pets.find((p) => p.id === id)!
export const serviceById = (id: string) => services.find((s) => s.id === id)!
export const vetById = (id: string) => vets.find((v) => v.id === id)!
