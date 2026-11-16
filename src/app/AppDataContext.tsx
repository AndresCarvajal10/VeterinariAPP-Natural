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
  liveAppointmentNotification,
  loadReadIds,
  saveReadIds,
  type AppointmentCreatedEvent,
} from '../features/notifications/notifications'
import { listPets } from '../features/pets/petsApi'
import { ApiError, apiUrl } from '../lib/api'
import { getSession } from '../lib/session'
import type { AppNotification, Appointment, Pet } from '../types'
import { todayIso } from '../utils/date'
import { useSession } from './SessionContext'

/** Estado de la conexión de notificaciones en tiempo real (SSE). */
export type LiveStatus = 'connecting' | 'open' | 'closed'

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
  notifications: AppNotification[]
  unreadCount: number
  markAllRead: () => void
  liveStatus: LiveStatus
  /** Última notificación recibida en vivo, para mostrarla como aviso emergente. */
  toast: AppNotification | null
  dismissToast: () => void
}

const AppDataContext = createContext<AppData | null>(null)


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
 * combinan los avisos recibidos en vivo (SSE) con avisos generados a partir de las citas, porque
 * el backend no las guarda.
 */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const { clientId } = useSession()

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

  const [live, setLive] = useState<AppNotification[]>([])
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('connecting')
  const [toast, setToast] = useState<AppNotification | null>(null)
  const [readIds, setReadIds] = useState(() => loadReadIds(clientId))
  const dismissToast = useCallback(() => setToast(null), [])

  // Canal en tiempo real. EventSource no admite encabezados, así que el token va en la URL
  // (así lo exige el backend). Se reconecta solo si la conexión se corta.
  useEffect(() => {
    const token = getSession()?.token
    if (!token) return
    const source = new EventSource(
      apiUrl(`/integrador/notifications/connection?token=${encodeURIComponent(token)}`),
    )
    source.addEventListener('open', () => setLiveStatus('open'))
    source.addEventListener('cita-creada', (event) => {
      let data: AppointmentCreatedEvent
      try {
        data = JSON.parse((event as MessageEvent<string>).data) as AppointmentCreatedEvent
      } catch {
        return
      }
      const notification = liveAppointmentNotification(data)
      setLive((list) => [notification, ...list])
      setToast(notification)
      // La cita puede haberla creado el personal: se refresca la lista.
      void reloadAppointments()
    })
    source.addEventListener('error', () => {
      // Sin sesión (cerrada o vencida) no tiene sentido seguir reintentando.
      if (!getSession()) source.close()
      setLiveStatus(source.readyState === EventSource.CLOSED ? 'closed' : 'connecting')
    })
    return () => source.close()
  }, [clientId, reloadAppointments])

  const value = useMemo<AppData>(() => {
    const petById: AppData['petById'] = (id, fallbackName) =>
      pets.items.find((p) => p.id === id) ?? {
        id,
        name: fallbackName || 'Tu mascota',
        breed: '',
        age: '',
      }
    const today = todayIso()
    const notifications = [
      ...live,
      ...buildVaccineNotifications(vaccines.items, today),
      ...buildAppointmentNotifications(
        appointments.items,
        (a) => petById(a.petId, a.petName).name,
        today,
      ),
    ].map((n) => ({ ...n, read: readIds.has(n.id) }))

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
      unreadCount: notifications.filter((n) => !n.read).length,
      markAllRead: () => {
        const next = new Set([...readIds, ...notifications.map((n) => n.id)])
        saveReadIds(clientId, next)
        setReadIds(next)
      },
      liveStatus,
      toast,
      dismissToast,
    }
  }, [
    clientId,
    pets,
    reloadPets,
    appointments,
    reloadAppointments,
    vaccines,
    live,
    liveStatus,
    toast,
    dismissToast,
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
