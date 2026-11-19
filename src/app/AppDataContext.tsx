import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { listAppointments } from '../features/appointments/appointmentsApi'
import { listUpcomingVaccines } from '../features/history/historyApi'
import {
  buildAppointmentNotifications,
  buildVaccineNotifications,
  loadReadIds,
  saveReadIds,
} from '../features/notifications/notifications'
import { listPets } from '../features/pets/petsApi'
import { ApiError } from '../lib/api'
import type { AppNotification, Appointment, Pet } from '../types'
import { todayIso } from '../utils/date'
import { useAppointmentsChanged, useInbox } from './InboxContext'
import { useSession } from './SessionContext'

export type LoadStatus = 'loading' | 'ready' | 'error'

/** Estado de una lista que viene de la API. */
interface Remote<T> {
  items: T[]
  status: LoadStatus
  error: string
}

interface AppData {
  /** Mascotas activas del cliente (las que se pueden agendar). */
  pets: Pet[]
  /** Todas las mascotas del cliente, incluidas las inactivas. */
  allPets: Pet[]
  petsStatus: LoadStatus
  petsError: string
  reloadPets: () => Promise<void>
  /**
   * Busca una mascota del cliente. Si no está en la lista, devuelve un marcador con
   * `fallbackName` (p. ej. el nombre que trae la cita) o "Tu mascota".
   */
  petById: (id: string, fallbackName?: string) => Pet
  appointments: Appointment[]
  appointmentsStatus: LoadStatus
  appointmentsError: string
  reloadAppointments: () => Promise<void>
  /** Avisos guardados (bandeja del backend) más recordatorios calculados con las citas y vacunas. */
  notifications: AppNotification[]
  unreadCount: number
  markRead: (id: string) => void
  markAllRead: () => void
}

const AppDataContext = createContext<AppData | null>(null)

const ACTION_APPOINTMENTS = { label: 'Ver mis citas', to: '/mis-citas' }


/**
 * Carga una lista de la API al montar y ofrece `reload`. Los setState ocurren en callbacks
 * asíncronos (no directamente en el efecto) y se ignoran si el componente ya se desmontó.
 */
function useRemoteList<T>(load: () => Promise<T[]>, fallbackError: string) {
  const [state, setState] = useState<Remote<T>>({ items: [], status: 'loading', error: '' })

  const apply = useCallback(
    (result: { items: T[] } | { error: unknown }) =>
      setState(
        'items' in result
          ? { items: result.items, status: 'ready', error: '' }
          : {
              items: [],
              status: 'error',
              error: result.error instanceof ApiError ? result.error.message : fallbackError,
            },
      ),
    [fallbackError],
  )

  useEffect(() => {
    let active = true
    load()
      .then((items) => active && apply({ items }))
      .catch((error: unknown) => active && apply({ error }))
    return () => {
      active = false
    }
  }, [load, apply])

  const reload = useCallback(async () => {
    try {
      apply({ items: await load() })
    } catch (error) {
      apply({ error })
    }
  }, [load, apply])

  return [state, reload] as const
}

/**
 * Estado compartido de la zona del cliente: mascotas, citas y notificaciones. Las notificaciones
 * combinan la bandeja de avisos guardados del backend (`InboxProvider`, que debe envolver a este
 * proveedor) con recordatorios calculados a partir de las citas y las vacunas.
 */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const { clientId } = useSession()
  const inbox = useInbox()

  const loadPets = useCallback(() => listPets(clientId), [clientId])
  const loadAppointments = useCallback(() => listAppointments(clientId), [clientId])
  const [pets, reloadPets] = useRemoteList(loadPets, 'No pudimos cargar tus mascotas.')
  const [appointments, reloadAppointments] = useRemoteList(
    loadAppointments,
    'No pudimos cargar tus citas.',
  )
  // Recordatorios de vacunas: dosis vencidas o en los próximos 30 días.
  const loadVaccines = useCallback(() => listUpcomingVaccines(clientId), [clientId])
  const [vaccines] = useRemoteList(loadVaccines, '')

  // Estado "leída" de los recordatorios calculados (los avisos guardados lo llevan en el backend).
  const [readIds, setReadIds] = useState(() => loadReadIds(clientId))

  // Una cita creada, cancelada o reprogramada por otra persona (p. ej. la recepción) llega por SSE.
  const refreshAppointments = useCallback(() => void reloadAppointments(), [reloadAppointments])
  useAppointmentsChanged(refreshAppointments)

  const value = useMemo<AppData>(() => {
    const petById: AppData['petById'] = (id, fallbackName) =>
      pets.items.find((p) => p.id === id) ?? {
        id,
        name: fallbackName || 'Tu mascota',
        breed: '',
        age: '',
      }
    const today = todayIso()
    // Una cancelación que ya está en la bandeja (con su motivo) no se repite como recordatorio.
    const cancelledNotices = new Set(
      inbox.notices.filter((n) => n.type === 'cita-cancelada' && n.agendaId).map((n) => `cita-${n.agendaId}-cancelada`),
    )
    const derived = [
      ...buildVaccineNotifications(vaccines.items, today),
      ...buildAppointmentNotifications(appointments.items, (a) => petById(a.petId, a.petName).name, today),
    ]
      .filter((n) => !cancelledNotices.has(n.id))
      .map((n) => ({ ...n, read: readIds.has(n.id) }))
    const notices = inbox.notices.map((n) => ({ ...n, action: ACTION_APPOINTMENTS }))
    const notifications = [...notices, ...derived]
    const derivedUnread = derived.filter((n) => !n.read).length

    return {
      pets: pets.items.filter((p) => p.active !== false),
      allPets: pets.items,
      petsStatus: pets.status,
      petsError: pets.error,
      reloadPets,
      petById,
      appointments: appointments.items,
      appointmentsStatus: appointments.status,
      appointmentsError: appointments.error,
      reloadAppointments,
      notifications,
      unreadCount: inbox.unread + derivedUnread,
      markRead: (id) => {
        const notice = inbox.notices.find((n) => n.id === id)
        if (notice) {
          void inbox.markRead(notice.noticeId)
          return
        }
        const next = new Set([...readIds, id])
        saveReadIds(clientId, next)
        setReadIds(next)
      },
      markAllRead: () => {
        if (inbox.unread > 0) void inbox.markAllRead()
        const next = new Set([...readIds, ...derived.map((n) => n.id)])
        saveReadIds(clientId, next)
        setReadIds(next)
      },
    }
  }, [
    clientId,
    pets,
    reloadPets,
    appointments,
    reloadAppointments,
    vaccines,
    inbox,
    readIds,
  ])

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData debe usarse dentro de AppDataProvider')
  return ctx
}
