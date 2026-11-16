import { ApiError, apiRequest, type ApiEnvelope } from '../../lib/api'
import type { Pet } from '../../types'
import { fromApiDate } from '../../utils/date'
import { formatAge } from '../pets/petsApi'

/** Atención clínica registrada por el veterinario (solo lectura para el tutor). */
export interface Attention {
  id: string
  /** YYYY-MM-DD */
  date: string
  vetName: string
  reason: string
  diagnosis: string
  procedures: string
  notes: string
  weightKg: number | null
  temperatureC: number | null
}

export type TreatmentStatus = 'EN_CURSO' | 'FINALIZADO' | 'SUSPENDIDO'

export interface Treatment {
  id: string
  medicine: string
  dose: string
  frequency: string
  instructions: string
  /** YYYY-MM-DD */
  start: string
  end: string | null
  status: TreatmentStatus
  vetName: string
}

export interface Vaccine {
  id: string
  petId: string
  petName: string
  name: string
  batch: string
  /** YYYY-MM-DD */
  applied: string
  nextDose: string | null
  notes: string
  vetName: string
}

export interface ClinicalHistory {
  /** Datos de la mascota (vienen en la misma respuesta). */
  pet: Pet
  /** Dueño de la mascota. */
  ownerId: number
  attentions: Attention[]
  treatments: Treatment[]
  vaccines: Vaccine[]
}

interface ApiAttention {
  atencionId: number
  fechaAtencion: string
  medicoNombre: string | null
  motivoConsulta: string | null
  diagnostico: string
  procedimientos: string | null
  observaciones: string | null
  pesoKg: number | null
  temperaturaC: number | null
}

interface ApiTreatment {
  tratamientoId: number
  medicamento: string
  dosis: string
  frecuencia: string | null
  indicaciones: string | null
  fechaInicio: string
  fechaFin: string | null
  estado: TreatmentStatus
  medicoNombre: string | null
}

interface ApiVaccine {
  vacunaId: number
  mascotaId: number
  mascotaNombre: string | null
  nombre: string
  lote: string | null
  fechaAplicacion: string
  proximaDosis: string | null
  observaciones: string | null
  medicoNombre: string | null
}

interface ApiHistory {
  mascota: {
    idMascota: number
    nombreMascota: string
    tipoRaza: string | null
    edad: number
    genero: string | null
    razaId: number | null
    clienteId: number
    activo: boolean | null
  }
  atenciones: ApiAttention[] | null
  tratamientos: ApiTreatment[] | null
  vacunas: ApiVaccine[] | null
}

const text = (value: string | null | undefined) => value?.trim() ?? ''

const toVaccine = (v: ApiVaccine): Vaccine => ({
  id: String(v.vacunaId),
  petId: String(v.mascotaId),
  petName: text(v.mascotaNombre),
  name: v.nombre,
  batch: text(v.lote),
  applied: fromApiDate(v.fechaAplicacion),
  nextDose: v.proximaDosis ? fromApiDate(v.proximaDosis) : null,
  notes: text(v.observaciones),
  vetName: text(v.medicoNombre),
})

/** Historia clínica completa de una mascota; cada lista, de lo más reciente a lo más antiguo. */
export async function getPetHistory(petId: string): Promise<ClinicalHistory> {
  const res = await apiRequest<ApiEnvelope<ApiHistory>>(`/integrador/clinicalHistory/pets/${petId}`)
  const h = res.responseObj
  const m = h.mascota
  return {
    pet: {
      id: String(m.idMascota),
      name: m.nombreMascota,
      breed: text(m.tipoRaza),
      age: formatAge(m.edad),
      ageYears: m.edad,
      gender: text(m.genero),
      breedId: m.razaId ?? undefined,
      active: m.activo !== false,
    },
    ownerId: m.clienteId,
    attentions: (h.atenciones ?? []).map((a) => ({
      id: String(a.atencionId),
      date: fromApiDate(a.fechaAtencion),
      vetName: text(a.medicoNombre),
      reason: text(a.motivoConsulta),
      diagnosis: a.diagnostico,
      procedures: text(a.procedimientos),
      notes: text(a.observaciones),
      weightKg: a.pesoKg,
      temperatureC: a.temperaturaC,
    })),
    treatments: (h.tratamientos ?? []).map((t) => ({
      id: String(t.tratamientoId),
      medicine: t.medicamento,
      dose: t.dosis,
      frequency: text(t.frecuencia),
      instructions: text(t.indicaciones),
      start: fromApiDate(t.fechaInicio),
      end: t.fechaFin ? fromApiDate(t.fechaFin) : null,
      status: t.estado,
      vetName: text(t.medicoNombre),
    })),
    vaccines: (h.vacunas ?? []).map(toVaccine),
  }
}

/**
 * Vacunas del cliente con la próxima dosis vencida o en los próximos `days` días (solo la última
 * aplicación de cada vacuna y solo mascotas activas). Sin vacunas pendientes devuelve [].
 */
export async function listUpcomingVaccines(clientId: number, days = 30): Promise<Vaccine[]> {
  try {
    const res = await apiRequest<ApiEnvelope<ApiVaccine[] | null>>(
      '/integrador/clinicalHistory/vaccines/upcoming',
      { query: { days, clienteId: clientId } },
    )
    return (res.responseObj ?? []).map(toVaccine)
  } catch (error) {
    // Los recordatorios de vacunas son un complemento: si fallan no deben romper la app.
    if (error instanceof ApiError) return []
    throw error
  }
}
