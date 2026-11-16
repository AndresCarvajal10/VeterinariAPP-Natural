import { CLINIC } from '../../data/mock'
import { ApiError, apiRequest, type ApiEnvelope } from '../../lib/api'
import type { Appointment, Vet } from '../../types'
import { addMinutes, fromApiDate, fromApiTime, toApiDate, toApiTime } from '../../utils/date'
import { statusFromDescription } from './status'

/** Duración de una cita: el backend reserva bloques de 30 minutos por veterinario. */
export const APPOINTMENT_MINUTES = 30

const NO_APPOINTMENTS_MESSAGE = 'El usuario no tiene citas agendadas'

/** Elemento de GET /agendaCita/list. */
interface ApiAppointment {
  agendaCitaId: number
  /** La lista lo incluye pero, por ahora, siempre llega en 0. */
  mascotaId?: number
  descripcion: string | null
  fechaInicio: string
  horaInicio: string
  estado: string | null
}

/** GET /agendaCita/AnAppointment/details: la cita más su mascota y su veterinario. */
interface ApiAppointmentDetail extends ApiAppointment {
  mascotaId: number
  nombreVeterinario: string | null
}

interface ApiSelectors {
  selectorVeterinarians: { idVeterinarian: number; nombre: string }[] | null
}

/** Datos para agendar o reprogramar. */
export interface AppointmentInput {
  petId: string
  vetId: string
  reason: string
  /** YYYY-MM-DD */
  date: string
  /** HH:mm */
  time: string
}

function toAppointment(a: ApiAppointment, detail?: ApiAppointmentDetail): Appointment {
  const date = fromApiDate(a.fechaInicio)
  const start = fromApiTime(a.horaInicio)
  return {
    id: String(a.agendaCitaId),
    code: `#VT-${toApiDate(date).slice(2)}-${a.agendaCitaId}`,
    petId: String(detail?.mascotaId || a.mascotaId || '') || '',
    reason: a.descripcion?.trim() || 'Consulta',
    vetName: detail?.nombreVeterinario?.trim() || '',
    date,
    start,
    end: addMinutes(start, APPOINTMENT_MINUTES),
    clinic: CLINIC,
    status: statusFromDescription(a.estado),
  }
}

/**
 * Citas del cliente. La lista del backend no trae la mascota ni el veterinario, así que se pide
 * el detalle de cada cita en paralelo. Si el detalle de una falla, la cita se muestra igual.
 */
export async function listAppointments(clientId: number, username: string): Promise<Appointment[]> {
  let list: ApiAppointment[]
  try {
    const res = await apiRequest<ApiEnvelope<ApiAppointment[] | null>>('/integrador/agendaCita/list', {
      query: { idClient: clientId },
    })
    list = res.responseObj ?? []
  } catch (error) {
    // El backend responde con error, no con una lista vacía, cuando no hay citas.
    if (error instanceof ApiError && error.message === NO_APPOINTMENTS_MESSAGE) return []
    throw error
  }

  return Promise.all(
    list.map(async (a) => {
      try {
        const res = await apiRequest<ApiEnvelope<ApiAppointmentDetail>>(
          '/integrador/agendaCita/AnAppointment/details',
          { query: { idAppointment: a.agendaCitaId, idClient: clientId, username } },
        )
        return toAppointment(a, res.responseObj)
      } catch {
        return toAppointment(a)
      }
    }),
  )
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
