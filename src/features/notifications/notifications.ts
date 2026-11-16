import type { AppNotification, Appointment } from '../../types'
import type { Vaccine } from '../history/historyApi'
import { addDays, longDate, nowTime, shortDate } from '../../utils/date'
import { byDateAsc, isPending } from '../appointments/status'

/** Días hacia delante (próximas citas) y hacia atrás (cambios recientes) que se notifican. */
const WINDOW_DAYS = 14

const withVet = (a: Appointment) => (a.vetName ? ` con ${a.vetName}` : '')

const ACTION_APPOINTMENTS = { label: 'Ver mis citas', to: '/mis-citas' }

/**
 * El backend no guarda notificaciones: se generan a partir de las citas reales del cliente.
 * Los ids son estables (cita + estado) para que el estado "leída" se conserve entre visitas
 * y una cita que cambia de estado vuelva a avisar.
 */
export function buildAppointmentNotifications(
  appointments: Appointment[],
  petName: (a: Appointment) => string,
  today: string,
): AppNotification[] {
  const until = addDays(today, WINDOW_DAYS)
  const since = addDays(today, -WINDOW_DAYS)
  const list: AppNotification[] = []
  // Próximas: la más cercana primero; recientes (pasadas): la más reciente primero.
  const sorted = [...appointments].sort((x, y) =>
    x.date >= today && y.date >= today ? byDateAsc(x, y) : byDateAsc(y, x),
  )

  for (const a of sorted) {
    const pet = petName(a)
    const base = { id: `cita-${a.id}-${a.status}`, read: false, action: ACTION_APPOINTMENTS }
    const when = `${longDate(a.date)} · ${a.start}–${a.end}`

    if (isPending(a) && a.date === today) {
      list.push({
        ...base,
        kind: 'cita',
        icon: 'calendarClock',
        title: `Hoy cuidamos de ${pet}`,
        body: `Te esperamos hoy a las ${a.start} para ${a.reason.toLowerCase()}${withVet(a)}. Recuerda traer su cartilla sanitaria.`,
        timeLabel: `Hoy · ${a.start}`,
        group: 'hoy',
      })
    } else if (isPending(a) && a.date > today && a.date <= until) {
      const byStatus = {
        confirmada: { icon: 'calendarCheck', title: `La cita de ${pet} está confirmada` },
        reprogramada: { icon: 'edit', title: `La cita de ${pet} se reprogramó` },
        programada: { icon: 'calendarPlus', title: `Próxima visita de ${pet}` },
      } as const
      const { icon, title } = byStatus[a.status as keyof typeof byStatus]
      list.push({
        ...base,
        kind: 'cita',
        icon,
        title,
        body: `${when} · ${a.reason}${withVet(a)}.`,
        timeLabel: shortDate(a.date),
        group: 'proximas',
      })
    } else if (a.date >= since) {
      // Cambios recientes: cancelaciones (también de citas futuras), atenciones y ausencias.
      if (a.status === 'cancelada') {
        list.push({
          ...base,
          kind: 'cita',
          icon: 'calendarX',
          title: `La cita de ${pet} se canceló`,
          body: `${a.reason} del ${when}. Puedes reservar una nueva cuando quieras.`,
          timeLabel: shortDate(a.date),
          group: 'recientes',
          action: { label: 'Reservar una cita', to: '/reservar' },
        })
      } else if (a.status === 'atendida') {
        list.push({
          ...base,
          kind: 'cuidado',
          icon: 'heart',
          title: `Visita de ${pet} completada`,
          body: `${a.reason} el ${longDate(a.date)}${withVet(a)}. Gracias por confiar en nosotros.`,
          timeLabel: shortDate(a.date),
          group: 'recientes',
        })
      } else if (a.status === 'no-asistio') {
        list.push({
          ...base,
          kind: 'cita',
          icon: 'calendarX',
          title: `${pet} no pudo venir a su cita`,
          body: `${a.reason} del ${when}. Si lo necesitas, reserva una nueva cita.`,
          timeLabel: shortDate(a.date),
          group: 'recientes',
          action: { label: 'Reservar una cita', to: '/reservar' },
        })
      }
    }
  }

  return list
}

/**
 * Recordatorios de vacunas con la próxima dosis vencida o cercana. El id incluye la fecha de la
 * dosis para que, si se aplica un refuerzo, el nuevo recordatorio vuelva a salir como no leído.
 */
export function buildVaccineNotifications(vaccines: Vaccine[], today: string): AppNotification[] {
  return vaccines
    .filter((v) => v.nextDose !== null)
    .map((v) => {
      const pet = v.petName || 'tu mascota'
      const due = v.nextDose as string
      const overdue = due < today
      return {
        id: `vacuna-${v.id}-${due}`,
        kind: 'cuidado',
        icon: 'shield',
        title: overdue
          ? `La vacuna ${v.name} de ${pet} está pendiente`
          : `Se acerca la vacuna ${v.name} de ${pet}`,
        body: overdue
          ? `La próxima dosis era el ${longDate(due)}. Reserva una cita para ponerla al día.`
          : `La próxima dosis es el ${longDate(due)}. Puedes reservar ya su cita.`,
        timeLabel: due === today ? 'Hoy' : shortDate(due),
        group: due <= today ? 'hoy' : 'proximas',
        read: false,
        action: { label: 'Reservar una cita', to: '/reservar' },
      }
    })
}

/** Contenido del evento SSE `cita-creada`: los mismos formatos que se envían al agendar. */
export interface AppointmentCreatedEvent {
  description: string
  /** yyyyMMdd */
  fecha: string
  /** HHmmss */
  hora: string
}

/** Notificación para una cita registrada mientras el cliente tiene la app abierta. */
export function liveAppointmentNotification(event: AppointmentCreatedEvent): AppNotification {
  const date = `${event.fecha.slice(0, 4)}-${event.fecha.slice(4, 6)}-${event.fecha.slice(6, 8)}`
  const time = `${event.hora.slice(0, 2)}:${event.hora.slice(2, 4)}`
  return {
    id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: 'cita',
    icon: 'checkCircle',
    title: 'Nueva cita registrada',
    body: `${event.description} · ${longDate(date)} a las ${time}.`,
    timeLabel: `Ahora · ${nowTime()}`,
    group: 'ahora',
    read: false,
    action: ACTION_APPOINTMENTS,
  }
}

/** Ids de notificaciones leídas, guardados en este navegador para cada cliente. */
const readKey = (clientId: number) => `vetalia.notificaciones.leidas.${clientId}`

export function loadReadIds(clientId: number): Set<string> {
  try {
    const raw = localStorage.getItem(readKey(clientId))
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set()
  }
}

export function saveReadIds(clientId: number, ids: Set<string>) {
  try {
    localStorage.setItem(readKey(clientId), JSON.stringify([...ids]))
  } catch {
    // Sin almacenamiento disponible: el estado "leída" solo dura esta visita.
  }
}
