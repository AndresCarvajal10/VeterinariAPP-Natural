import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { initialAppointments, initialNotifications, pets as samplePets } from '../data/mock'
import { listPets } from '../features/pets/petsApi'
import { ApiError } from '../lib/api'
import type { AppNotification, Appointment, Pet } from '../types'
import { useSession } from './SessionContext'

type LoadStatus = 'loading' | 'ready' | 'error'

interface AppData {
  /** Mascotas activas del cliente (las que se pueden agendar). */
  pets: Pet[]
  /** Todas las mascotas del cliente, incluidas las inactivas. */
  allPets: Pet[]
  petsStatus: LoadStatus
  petsError: string
  reloadPets: () => Promise<void>
  petById: (id: string) => Pet
  appointments: Appointment[]
  notifications: AppNotification[]
  unreadCount: number
  addAppointment: (data: Omit<Appointment, 'id' | 'code' | 'status'>) => void
  updateAppointment: (id: string, data: Partial<Appointment>) => void
  cancelAppointment: (id: string) => void
  markAllRead: () => void
}

const AppDataContext = createContext<AppData | null>(null)

/**
 * Estado compartido de la zona del cliente. Las mascotas ya vienen de la API; las citas y las
 * notificaciones siguen siendo datos de ejemplo en memoria hasta integrar sus endpoints.
 */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const { clientId } = useSession()
  const [allPets, setAllPets] = useState<Pet[]>([])
  const [petsStatus, setPetsStatus] = useState<LoadStatus>('loading')
  const [petsError, setPetsError] = useState('')
  const [appointments, setAppointments] = useState(initialAppointments)
  const [notifications, setNotifications] = useState(initialNotifications)

  const applyPets = useCallback((pets: Pet[]) => {
    setAllPets(pets)
    setPetsStatus('ready')
  }, [])

  const applyPetsError = useCallback((error: unknown) => {
    setPetsError(error instanceof ApiError ? error.message : 'No pudimos cargar tus mascotas.')
    setPetsStatus('error')
  }, [])

  useEffect(() => {
    let active = true
    listPets(clientId)
      .then((pets) => active && applyPets(pets))
      .catch((error: unknown) => active && applyPetsError(error))
    return () => {
      active = false
    }
  }, [clientId, applyPets, applyPetsError])

  const reloadPets = useCallback(async () => {
    try {
      applyPets(await listPets(clientId))
    } catch (error) {
      applyPetsError(error)
    }
  }, [clientId, applyPets, applyPetsError])

  const value = useMemo<AppData>(() => {
    const pets = allPets.filter((p) => p.active !== false)
    return {
      pets,
      allPets,
      petsStatus,
      petsError,
      reloadPets,
      // Las citas de ejemplo apuntan a las mascotas de ejemplo: se buscan también allí hasta
      // que las citas vengan de la API.
      petById: (id) =>
        allPets.find((p) => p.id === id) ??
        samplePets.find((p) => p.id === id) ?? { id, name: 'Mascota', breed: '', age: '' },
      appointments,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      addAppointment: (data) =>
        setAppointments((list) => {
          const n = list.length + 1
          const compact = data.date.slice(2).replace(/-/g, '')
          return [
            ...list,
            {
              ...data,
              id: `a${Date.now()}`,
              code: `#VT-${compact}-${String(n).padStart(2, '0')}`,
              status: 'confirmada',
            },
          ]
        }),
      updateAppointment: (id, data) =>
        setAppointments((list) => list.map((a) => (a.id === id ? { ...a, ...data } : a))),
      cancelAppointment: (id) =>
        setAppointments((list) =>
          list.map((a) => (a.id === id ? { ...a, status: 'cancelada' } : a)),
        ),
      markAllRead: () => setNotifications((list) => list.map((n) => ({ ...n, read: true }))),
    }
  }, [allPets, petsStatus, petsError, reloadPets, appointments, notifications])

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData debe usarse dentro de AppDataProvider')
  return ctx
}
