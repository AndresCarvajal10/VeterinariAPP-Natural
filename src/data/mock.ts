import type { Service } from '../types'

/**
 * Datos que la API todavía no ofrece. Las mascotas, las citas, los veterinarios y el usuario ya
 * vienen del backend; aquí solo quedan los datos de la clínica y el catálogo orientativo de
 * servicios (el backend guarda el motivo como texto libre).
 */

export const CLINIC = 'Vetalia · Madrid Centro'
export const CLINIC_PHONE = '910 234 567'
export const CLINIC_HOURS = 'L–V, de 9:00 a 20:00'

export const services: Service[] = [
  { id: 'revision', name: 'Revisión general', durationMin: 30, price: 35 },
  { id: 'vacuna', name: 'Vacunación anual', durationMin: 30, price: 45 },
]
