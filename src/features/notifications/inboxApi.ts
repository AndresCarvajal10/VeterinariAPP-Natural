import { apiRequest, type ApiEnvelope } from '../../lib/api'
import type { AppNotification } from '../../types'
import { longDate, shortDate, todayIso } from '../../utils/date'

/** Tipos de aviso que guarda y envía el backend (catálogo `tipo_notificacion`). */
export type NoticeType = 'cita-creada' | 'cita-cancelada' | 'cita-reprogramada'

export const NOTICE_TYPES: NoticeType[] = ['cita-creada', 'cita-cancelada', 'cita-reprogramada']

/** Datos del evento: `cita-creada` usa {description, fecha yyyyMMdd, hora HHmmss}; los demás, la cita. */
interface NoticeData {
  agendaId?: number
  description?: string
  descripcion?: string
  fecha?: string
  hora?: string
  mascotaNombre?: string
  motivo?: string | null
}

interface ApiNotice {
  notificacionId: number
  tipo: string
  titulo: string
  mensaje: string
  datos: NoticeData | null
  leida: boolean
  /** yyyy-MM-ddTHH:mm:ss */
  fecha: string
}

export interface NoticePreference {
  tipo: string
  titulo: string
  descripcion: string
  activa: boolean
}

/** Aviso guardado: la notificación ya lista para pintar, más su id en el backend. */
export type Notice = AppNotification & {
  noticeId: number
  type: string
  agendaId?: number
  /** Fecha de la cita (YYYY-MM-DD), si el aviso la trae. */
  appointmentDate?: string
}

export interface Inbox {
  unread: number
  items: Notice[]
}

/** Acepta fechas yyyyMMdd o yyyy-MM-dd y horas HHmmss o HH:mm[:ss]. */
const isoDate = (f?: string) =>
  f && /^\d{8}$/.test(f) ? `${f.slice(0, 4)}-${f.slice(4, 6)}-${f.slice(6, 8)}` : (f ?? '')
const hhmm = (h?: string) => (h && /^\d{6}$/.test(h) ? `${h.slice(0, 2)}:${h.slice(2, 4)}` : (h ?? '').slice(0, 5))

const ICON = {
  'cita-creada': 'calendarPlus',
  'cita-cancelada': 'calendarX',
  'cita-reprogramada': 'edit',
} as const

/** Texto del aviso a partir de sus datos; si faltan, el mensaje que guardó el backend. */
function describe(type: string, d: NoticeData | null, fallback: string): string {
  const date = isoDate(d?.fecha)
  if (!d || !date) return fallback
  const what = (d.descripcion ?? d.description ?? '').trim() || 'Consulta'
  const pet = d.mascotaNombre ? ` de ${d.mascotaNombre}` : ''
  const when = `${longDate(date)} a las ${hhmm(d.hora)}`
  if (type === 'cita-cancelada') {
    return `${what}${pet} del ${when}.${d.motivo ? ` Motivo: ${d.motivo}.` : ''}`
  }
  if (type === 'cita-reprogramada') return `${what}${pet}: nueva fecha, ${when}.`
  return `${what}${pet} · ${when}.`
}

function timeLabel(fecha: string): string {
  const [day, time = ''] = fecha.split('T')
  return `${day === todayIso() ? 'Hoy' : shortDate(day)} · ${time.slice(0, 5)}`
}

function toNotice(n: ApiNotice): Notice {
  return {
    id: `aviso-${n.notificacionId}`,
    noticeId: n.notificacionId,
    type: n.tipo,
    agendaId: n.datos?.agendaId,
    appointmentDate: isoDate(n.datos?.fecha) || undefined,
    kind: 'cita',
    icon: ICON[n.tipo as NoticeType] ?? 'calendarClock',
    title: n.titulo,
    body: describe(n.tipo, n.datos, n.mensaje),
    timeLabel: timeLabel(n.fecha),
    group: 'avisos',
    read: n.leida,
  }
}

export async function getInbox(limit = 50): Promise<Inbox> {
  const res = await apiRequest<ApiEnvelope<{ noLeidas: number; items: ApiNotice[] | null }>>(
    '/integrador/notifications',
    { query: { limit } },
  )
  return { unread: res.responseObj.noLeidas, items: (res.responseObj.items ?? []).map(toNotice) }
}

export async function markNoticeRead(noticeId: number): Promise<void> {
  await apiRequest<ApiEnvelope<boolean>>(`/integrador/notifications/${noticeId}/read`, { method: 'PATCH' })
}

export async function markAllNoticesRead(): Promise<void> {
  await apiRequest<ApiEnvelope<boolean>>('/integrador/notifications/read-all', { method: 'PATCH' })
}

export async function getPreferences(): Promise<NoticePreference[]> {
  const res = await apiRequest<ApiEnvelope<NoticePreference[] | null>>('/integrador/notifications/preferences')
  return res.responseObj ?? []
}

export async function updatePreference(tipo: string, activa: boolean): Promise<NoticePreference[]> {
  const res = await apiRequest<ApiEnvelope<NoticePreference[] | null>>('/integrador/notifications/preferences', {
    method: 'PUT',
    body: { preferencias: [{ tipo, activa }] },
  })
  return res.responseObj ?? []
}

/** Aviso emergente para un evento SSE recién recibido (antes de recargar la bandeja). */
export function liveNotice(type: NoticeType, data: NoticeData): AppNotification {
  const titles = {
    'cita-creada': 'Nueva cita registrada',
    'cita-cancelada': 'Cita cancelada',
    'cita-reprogramada': 'Cita reprogramada',
  }
  return {
    id: `live-${Date.now()}`,
    kind: 'cita',
    icon: ICON[type],
    title: titles[type],
    body: describe(type, data, ''),
    timeLabel: 'Ahora',
    group: 'avisos',
    read: false,
  }
}
