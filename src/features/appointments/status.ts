import type { Appointment, AppointmentStatus } from '../../types'

/** Etiqueta y tono del distintivo de cada estado. */
export const STATUS_BADGE: Record<
  AppointmentStatus,
  { label: string; tone: 'success' | 'neutral' | 'danger' }
> = {
  programada: { label: 'Programada', tone: 'neutral' },
  confirmada: { label: 'Confirmada', tone: 'success' },
  reprogramada: { label: 'Reprogramada', tone: 'neutral' },
  atendida: { label: 'Atendida', tone: 'success' },
  'no-asistio': { label: 'No asistió', tone: 'danger' },
  cancelada: { label: 'Cancelada', tone: 'danger' },
}

/**
 * Reconoce el estado por el texto de estado_cita.descripcion (como hace el backend), no por su
 * id, que cambia entre bases de datos. Un texto desconocido se trata como programada.
 */
export function statusFromDescription(description: string | null): AppointmentStatus {
  const value = (description ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
  if (value.includes('cancel')) return 'cancelada'
  if (value.includes('no asist')) return 'no-asistio'
  if (value.includes('atendid')) return 'atendida'
  if (value.includes('reprogram')) return 'reprogramada'
  if (value.includes('confirm')) return 'confirmada'
  return 'programada'
}

/** Citas que todavía se pueden modificar o cancelar. */
export const isPending = (a: Pick<Appointment, 'status'>) =>
  a.status === 'programada' || a.status === 'confirmada' || a.status === 'reprogramada'

/** Pendiente y en una fecha de hoy en adelante. */
export const isUpcoming = (a: Pick<Appointment, 'status' | 'date'>, today: string) =>
  isPending(a) && a.date >= today

export const byDateAsc = (a: Pick<Appointment, 'date' | 'start'>, b: Pick<Appointment, 'date' | 'start'>) =>
  (a.date + a.start).localeCompare(b.date + b.start)
