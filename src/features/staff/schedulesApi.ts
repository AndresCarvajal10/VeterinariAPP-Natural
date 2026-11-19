import { apiRequest, type ApiEnvelope } from '../../lib/api'

/** Franja de atención: 1 = lunes … 7 = domingo; horas HH:mm. */
export interface Range {
  day: number
  start: string
  end: string
}

export interface WeekSchedule {
  /** El veterinario no tiene horario propio y se muestra el de la clínica. */
  usesClinic: boolean
  ranges: Range[]
}

interface ApiWeek {
  medicoId: number | null
  usaHorarioGeneral: boolean
  franjas: { diaSemana: number; horaInicio: string; horaFin: string }[] | null
}

const hhmm = (h: string) => h.slice(0, 5)

/** Horario de la clínica (sin `vetId`) o de un veterinario. */
export async function getSchedule(vetId?: string): Promise<WeekSchedule> {
  const res = await apiRequest<ApiEnvelope<ApiWeek>>('/integrador/schedules', {
    query: vetId ? { medicoId: vetId } : undefined,
  })
  return {
    usesClinic: Boolean(vetId) && res.responseObj.usaHorarioGeneral,
    ranges: (res.responseObj.franjas ?? []).map((f) => ({
      day: f.diaSemana,
      start: hhmm(f.horaInicio),
      end: hhmm(f.horaFin),
    })),
  }
}

/** Reemplaza la semana completa (solo ADMIN). A un veterinario, `[]` le devuelve el de la clínica. */
export async function saveSchedule(ranges: Range[], vetId?: string): Promise<void> {
  await apiRequest<ApiEnvelope<unknown>>('/integrador/schedules', {
    method: 'PUT',
    query: vetId ? { medicoId: vetId } : undefined,
    body: { franjas: ranges.map((r) => ({ diaSemana: r.day, horaInicio: r.start, horaFin: r.end })) },
  })
}

export const DURATION_KEY = 'duracion_cita_minutos'
export const MIN_DURATION = 5
export const MAX_DURATION = 240

/** Duración de las citas en minutos (parámetro del sistema; solo ADMIN). */
export async function getDuration(): Promise<number | null> {
  const res = await apiRequest<ApiEnvelope<{ clave: string; valor: string }[] | null>>('/integrador/parameters')
  const value = (res.responseObj ?? []).find((p) => p.clave === DURATION_KEY)?.valor
  return value ? Number(value) : null
}

export async function saveDuration(minutes: number): Promise<void> {
  await apiRequest<ApiEnvelope<unknown>>(`/integrador/parameters/${DURATION_KEY}`, {
    method: 'PUT',
    body: { valor: String(minutes) },
  })
}

/**
 * Comprueba las franjas antes de guardar: inicio anterior al fin y sin cruces el mismo día
 * (las mismas reglas que valida el backend). Devuelve el primer problema o ''.
 */
export function validateRanges(ranges: Range[], dayName: (day: number) => string): string {
  for (const r of ranges) {
    if (!r.start || !r.end) return `${dayName(r.day)}: completa la hora de inicio y de fin.`
    if (r.start >= r.end) return `${dayName(r.day)}: la hora de fin debe ser posterior a la de inicio.`
  }
  for (let day = 1; day <= 7; day++) {
    const list = ranges.filter((r) => r.day === day).sort((a, b) => a.start.localeCompare(b.start))
    for (let i = 1; i < list.length; i++) {
      if (list[i].start < list[i - 1].end) return `${dayName(day)}: hay franjas que se cruzan.`
    }
  }
  return ''
}
