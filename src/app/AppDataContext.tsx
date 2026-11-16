import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { initialAppointments, initialNotifications } from '../data/mock'
import type { AppNotification, Appointment } from '../types'

interface AppData {
  appointments: Appointment[]
  notifications: AppNotification[]
  unreadCount: number
  addAppointment: (data: Omit<Appointment, 'id' | 'code' | 'status'>) => void
  updateAppointment: (id: string, data: Partial<Appointment>) => void
  cancelAppointment: (id: string) => void
  markAllRead: () => void
}

const AppDataContext = createContext<AppData | null>(null)

/** Estado en memoria sobre datos mock; se reemplazará por la API cuando esté definida. */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const [appointments, setAppointments] = useState(initialAppointments)
  const [notifications, setNotifications] = useState(initialNotifications)

  const value = useMemo<AppData>(
    () => ({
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
    }),
    [appointments, notifications],
  )

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData debe usarse dentro de AppDataProvider')
  return ctx
}
