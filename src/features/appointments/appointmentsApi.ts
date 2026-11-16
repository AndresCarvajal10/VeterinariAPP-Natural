import { CLINIC } from '../../data/mock'
import { ApiError, apiRequest, type ApiEnvelope } from '../../lib/api'
import type { Appointment, Vet } from '../../types'
import { addMinutes, fromApiDate, fromApiTime, toApiDate, toApiTime } from '../../utils/date'
import { statusFromDescription } from './status'

/** Duración de una cita: el backend reserva bloques de 30 minutos por veterinario. */
export const APPOINTMENT_MINUTES = 30

const NO_APPOINTMENTS_MESSAGE = 'El usuario no tiene citas agendadas'

/** Elemento de GET /agendaCita/list (incluye la mascota y el veterinario de cada cita). */
interface ApiAppointment {
  agendaCitaId: number
  descripcion: string | null
  fechaInicio: string
  horaInicio: string
  estado: string | null
  mascotaId: number | null
  mascotaNombre: string | null
  /** null si la cita no tiene veterinario. */
  medicoId: number | null
  nombreVeterinario: string | null
}

interface ApiSelectors {
  selectorVeterinarians: { idVeterinarian: number; nombre: string }[] | null
}

/** Datos para agendar una cita. */
export interface AppointmentInput {
  petId: string
  vetId: string
  reason: string
  /** YYYY-MM-DD */
  date: string
  /** HH:mm */
  time: string
}

function toAppointment(a: ApiAppointment): Appointment {
  const date = fromApiDate(a.fechaInicio)
  const start = fromApiTime(a.horaInicio)
  return {
    id: String(a.agendaCitaId),
    code: `#VT-${toApiDate(date).slice(2)}-${a.agendaCitaId}`,
    petId: a.mascotaId ? String(a.mascotaId) : '',
    petName: a.mascotaNombre?.trim() || '',
    reason: a.descripcion?.trim() || 'Consulta',
    vetId: a.medicoId ? String(a.medicoId) : '',
    vetName: a.nombreVeterinario?.trim() || '',
    date,
    start,
    end: addMinutes(start, APPOINTMENT_MINUTES),
    clinic: CLINIC,
    status: statusFromDescription(a.estado),
  }
}

export async function listAppointments(clientId: number): Promise<Appointment[]> {
  try {
    const res = await apiRequest<ApiEnvelope<ApiAppointment[] | null>>('/integrador/agendaCita/list', {
      query: { idClient: clientId },
    })
    return (res.responseObj ?? []).map(toAppointment)
  } catch (error) {
    // El backend responde con error, no con una lista vacía, cuando no hay citas.
    if (error instanceof ApiError && error.message === NO_APPOINTMENTS_MESSAGE) return []
    throw error
  }
}

export async function scheduleAppointment(clientId: number, input: AppointmentInput): Promise<void> {
  await apiRequest<ApiEnvelope<boolean>>('/integrador/agendaCita/scheduleAnAppointment', {
    method: 'POST',
    body: {
      clienteId: clientId,
      medicoId: Number(input.vetId),
      mascotaId: Number(input.petId),
      description: input.reason,
      fecha: toApiDate(input.date),
      hora: toApiTime(input.time),
    },
  })
}

/**
 * Reprogramar solo cambia fecha, hora y veterinario (la mascota y el motivo se mantienen).
 * Sin `vetId`, el backend conserva el veterinario actual.
 */
export async function rescheduleAppointment(
  appointmentId: string,
  input: { vetId?: string; date: string; time: string },
): Promise<void> {
  await apiRequest<ApiEnvelope<unknown>>(`/integrador/agendaCita/${appointmentId}/reschedule`, {
    method: 'PATCH',
    body: {
      fecha: toApiDate(input.date),
      hora: toApiTime(input.time),
      ...(input.vetId ? { medicoId: Number(input.vetId) } : {}),
    },
  })
}

export async function cancelAppointment(clientId: number, appointmentId: string): Promise<void> {
  await apiRequest<ApiEnvelope<boolean>>('/integrador/agendaCita/cancelledAppointment', {
    method: 'PATCH',
    body: { idCliente: clientId, idAppointment: Number(appointmentId) },
  })
}

/** Veterinarios activos (la lista de selección solo trae los activos). */
export async function listVets(clientId: number): Promise<Vet[]> {
  const res = await apiRequest<ApiEnvelope<ApiSelectors>>('/integrador/selectors/All', {
    query: { idClient: clientId },
  })
  return (res.responseObj.selectorVeterinarians ?? []).map((v) => ({
    id: String(v.idVeterinarian),
    name: v.nombre,
  }))
}
