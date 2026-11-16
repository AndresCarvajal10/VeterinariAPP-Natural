import { apiRequest, type ApiEnvelope } from '../../lib/api'
import { toApiDate } from '../../utils/date'

/** Límites de longitud del backend (ClinicalAttentionCreateDTO, TreatmentCreateDTO, VaccineCreateDTO). */
export const LIMITS = { short: 200, reason: 500, batch: 100, long: 4000 } as const

export interface AttentionInput {
  appointmentId: string
  reason: string
  diagnosis: string
  procedures: string
  notes: string
  weightKg: number | null
  temperatureC: number | null
}

export interface TreatmentInput {
  medicine: string
  dose: string
  frequency: string
  instructions: string
  /** YYYY-MM-DD */
  start: string
  end: string
}

export interface VaccineInput {
  name: string
  batch: string
  /** YYYY-MM-DD */
  applied: string
  nextDose: string
  notes: string
}

/** Texto opcional: vacío se envía como null, como espera el backend. */
const opt = (value: string) => value.trim() || null

/** Registra la atención de una cita (solo el veterinario asignado). Devuelve el id de la atención. */
export async function createAttention(input: AttentionInput): Promise<string> {
  const res = await apiRequest<ApiEnvelope<{ atencionId: number }>>(
    '/integrador/clinicalHistory/attentions',
    {
      method: 'POST',
      body: {
        agendaId: Number(input.appointmentId),
        motivoConsulta: opt(input.reason),
        diagnostico: input.diagnosis.trim(),
        procedimientos: opt(input.procedures),
        observaciones: opt(input.notes),
        pesoKg: input.weightKg,
        temperaturaC: input.temperatureC,
      },
    },
  )
  return String(res.responseObj.atencionId)
}

export async function createTreatment(
  petId: string,
  attentionId: string,
  input: TreatmentInput,
): Promise<void> {
  await apiRequest<ApiEnvelope<unknown>>('/integrador/clinicalHistory/treatments', {
    method: 'POST',
    body: {
      mascotaId: Number(petId),
      atencionId: Number(attentionId),
      medicamento: input.medicine.trim(),
      dosis: input.dose.trim(),
      frecuencia: opt(input.frequency),
      indicaciones: opt(input.instructions),
      fechaInicio: toApiDate(input.start),
      fechaFin: input.end ? toApiDate(input.end) : null,
    },
  })
}

export async function createVaccine(
  petId: string,
  attentionId: string,
  input: VaccineInput,
): Promise<void> {
  await apiRequest<ApiEnvelope<unknown>>('/integrador/clinicalHistory/vaccines', {
    method: 'POST',
    body: {
      mascotaId: Number(petId),
      atencionId: Number(attentionId),
      nombre: input.name.trim(),
      lote: opt(input.batch),
      fechaAplicacion: toApiDate(input.applied),
      proximaDosis: input.nextDose ? toApiDate(input.nextDose) : null,
      observaciones: opt(input.notes),
    },
  })
}
