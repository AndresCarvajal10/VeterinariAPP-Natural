import { apiRequest, type ApiEnvelope } from '../../lib/api'
import type { AppointmentStatus, Vet } from '../../types'
import { addMinutes, fromApiDate, fromApiTime, toApiDate } from '../../utils/date'
import { APPOINTMENT_MINUTES } from '../appointments/appointmentsApi'
import { statusFromDescription } from '../appointments/status'

/** Cita de la agenda del veterinario (objeto cita del backend). */
export interface AgendaItem {
  id: string
  vetId: string
  /** YYYY-MM-DD */
  date: string
  /** HH:mm */
  start: string
  end: string
  reason: string
  status: AppointmentStatus
  clientId: string
  clientName: string
  clientPhone: string
  petId: string
  petName: string
  /** Motivo de la cancelación (CIT-07), si lo dejaron. */
  cancelReason?: string
}

interface ApiAgendaItem {
  agendaId: number
  medicoId: number
  fecha: string
  hora: string
  descripcion: string | null
  estado: string | null
  clienteId: number
  clienteNombre: string | null
  clienteTelefono: string | null
  mascotaId: number
  mascotaNombre: string | null
  motivoCancelacion?: string | null
}

/** Estado de cita con el id que tiene en esta base de datos (los ids cambian entre bases). */
export interface StatusOption {
  id: number
  status: AppointmentStatus
}

interface ApiSelectors {
  selectorEstadoList: { idEstado: number; descripcion: string }[] | null
  selectorVeterinarians: { idVeterinarian: number; nombre: string }[] | null
}

const toItem = (a: ApiAgendaItem): AgendaItem => {
  const start = fromApiTime(a.hora)
  return {
    id: String(a.agendaId),
    vetId: String(a.medicoId),
    date: fromApiDate(a.fecha),
    start,
    end: addMinutes(start, APPOINTMENT_MINUTES),
    reason: a.descripcion?.trim() || 'Consulta',
    status: statusFromDescription(a.estado),
    clientId: String(a.clienteId),
    clientName: a.clienteNombre?.trim() || 'Tutor',
    clientPhone: a.clienteTelefono?.trim() || '',
    petId: String(a.mascotaId),
    petName: a.mascotaNombre?.trim() || 'Mascota',
    cancelReason: a.motivoCancelacion?.trim() || undefined,
  }
}

/**
 * Citas de un día, ordenadas por hora. Un veterinario ve la suya sin enviar `vetId`; el
 * administrador debe indicar de qué veterinario.
 */
export async function getAgenda(date: string, vetId?: string): Promise<AgendaItem[]> {
  const res = await apiRequest<ApiEnvelope<ApiAgendaItem[] | null>>(
    '/integrador/agendaCita/veterinarian',
    { query: { fecha: toApiDate(date), ...(vetId ? { medicoId: vetId } : {}) } },
  )
  return (res.responseObj ?? []).map(toItem)
}

/** Cambia el estado de una cita. El backend valida qué cambios están permitidos. */
export async function changeAppointmentStatus(appointmentId: string, statusId: number): Promise<void> {
  await apiRequest<ApiEnvelope<unknown>>(`/integrador/agendaCita/${appointmentId}/status`, {
    method: 'PATCH',
    body: { estadoId: statusId },
  })
}

/** Estados de cita y veterinarios activos de la lista de selección. */
export async function getStaffSelectors(
  clientId: number,
): Promise<{ statuses: StatusOption[]; vets: Vet[] }> {
  const res = await apiRequest<ApiEnvelope<ApiSelectors>>('/integrador/selectors/All', {
    query: { idClient: clientId },
  })
  return {
    statuses: (res.responseObj.selectorEstadoList ?? []).map((s) => ({
      id: s.idEstado,
      status: statusFromDescription(s.descripcion),
    })),
    vets: (res.responseObj.selectorVeterinarians ?? []).map((v) => ({
      id: String(v.idVeterinarian),
      name: v.nombre,
    })),
  }
}

/** Cambios de estado que permite el backend (AppointmentStatus.canTransitionTo). */
export function allowedTransitions(status: AppointmentStatus): AppointmentStatus[] {
  if (status === 'programada' || status === 'reprogramada') return ['confirmada', 'atendida', 'no-asistio']
  if (status === 'confirmada') return ['atendida', 'no-asistio']
  return []
}
