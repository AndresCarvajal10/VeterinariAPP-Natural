import { apiRequest, type ApiEnvelope } from '../../lib/api'
import { fromApiDate, toApiDate } from '../../utils/date'

/** Período del reporte (YYYY-MM-DD, ambos incluidos) y, solo para ADMIN, un veterinario. */
export interface ReportQuery {
  from: string
  to: string
  vetId?: string
}

interface ApiReport<T> {
  desde: string
  hasta: string
  medicoId: number | null
  total: number
  items: T[] | null
}

export interface Report<T> {
  total: number
  items: T[]
}

export interface StatusCount {
  statusId: number
  label: string
  /** Código fijo: PROGRAMADA, REPROGRAMADA, CONFIRMADA, ATENDIDA, NO_ASISTIO, CANCELADA o DESCONOCIDO. */
  code: string
  count: number
}

export interface VetAttentions {
  vetId: number
  vetName: string
  active: boolean
  attentions: number
  pets: number
}

export interface AttendedPet {
  petId: number
  petName: string
  breed: string
  clientId: number
  owner: string
  attentions: number
  /** YYYY-MM-DD */
  lastAttention: string
}

/** Máximo que permite el backend. */
export const MAX_REPORT_DAYS = 366

async function getReport<T>(path: string, q: ReportQuery): Promise<Report<T>> {
  const res = await apiRequest<ApiEnvelope<ApiReport<T>>>(`/integrador/reports/${path}`, {
    query: { desde: toApiDate(q.from), hasta: toApiDate(q.to), ...(q.vetId ? { medicoId: q.vetId } : {}) },
  })
  return { total: res.responseObj.total, items: res.responseObj.items ?? [] }
}

export async function appointmentsByStatus(q: ReportQuery): Promise<Report<StatusCount>> {
  const r = await getReport<{ estadoId: number; estado: string; status: string; cantidad: number }>(
    'appointmentsByStatus',
    q,
  )
  return {
    total: r.total,
    items: r.items.map((i) => ({ statusId: i.estadoId, label: i.estado, code: i.status, count: i.cantidad })),
  }
}

export async function attentionsByVet(q: ReportQuery): Promise<Report<VetAttentions>> {
  const r = await getReport<{
    medicoId: number
    veterinario: string
    activo: boolean
    atenciones: number
    mascotas: number
  }>('attentionsByVeterinarian', q)
  return {
    total: r.total,
    items: r.items.map((i) => ({
      vetId: i.medicoId,
      vetName: i.veterinario,
      active: i.activo,
      attentions: i.atenciones,
      pets: i.mascotas,
    })),
  }
}

export async function attendedPets(q: ReportQuery): Promise<Report<AttendedPet>> {
  const r = await getReport<{
    mascotaId: number
    mascotaNombre: string
    raza: string | null
    clienteId: number
    propietario: string
    atenciones: number
    ultimaAtencion: string
  }>('attendedPets', q)
  return {
    total: r.total,
    items: r.items.map((i) => ({
      petId: i.mascotaId,
      petName: i.mascotaNombre,
      breed: i.raza ?? '',
      clientId: i.clienteId,
      owner: i.propietario,
      attentions: i.atenciones,
      lastAttention: fromApiDate(i.ultimaAtencion),
    })),
  }
}

/** Descarga un CSV (separado por ";" y con BOM, para que Excel en español lo abra bien). */
export function downloadCsv(fileName: string, header: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const text = String(v)
    return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const csv = [header, ...rows].map((r) => r.map(escape).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
