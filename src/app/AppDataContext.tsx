import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { initialNotifications } from '../data/mock'
import { listAppointments } from '../features/appointments/appointmentsApi'
import { listPets } from '../features/pets/petsApi'
import { ApiError } from '../lib/api'
import type { AppNotification, Appointment, Pet } from '../types'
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
  notifications: AppNotification[]
  unreadCount: number
  markAllRead: () => void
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
 * Estado compartido de la zona del cliente. Mascotas y citas vienen de la API; las
 * notificaciones siguen siendo datos de ejemplo hasta integrar el canal en tiempo real.
 */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const { clientId } = useSession()
  const [notifications, setNotifications] = useState(initialNotifications)

  const loadPets = useCallback(() => listPets(clientId), [clientId])
  const loadAppointments = useCallback(() => listAppointments(clientId), [clientId])
  const [pets, reloadPets] = useRemoteList(loadPets, 'No pudimos cargar tus mascotas.')
  const [appointments, reloadAppointments] = useRemoteList(
    loadAppointments,
    'No pudimos cargar tus citas.',
  )

  const value = useMemo<AppData>(
    () => ({
      pets: pets.items.filter((p) => p.active !== false),
      allPets: pets.items,
      petsStatus: pets.status,
      petsError: pets.error,
      reloadPets,
      petById: (id, fallbackName) =>
        pets.items.find((p) => p.id === id) ?? {
          id,
          name: fallbackName || 'Tu mascota',
          breed: '',
          age: '',
        },
      appointments: appointments.items,
      appointmentsStatus: appointments.status,
      appointmentsError: appointments.error,
      reloadAppointments,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      markAllRead: () => setNotifications((list) => list.map((n) => ({ ...n, read: true }))),
    }),
    [pets, reloadPets, appointments, reloadAppointments, notifications],
  )

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData debe usarse dentro de AppDataProvider')
  return ctx
}
