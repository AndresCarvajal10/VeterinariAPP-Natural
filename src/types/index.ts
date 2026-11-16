export interface Pet {
  id: string
  name: string
  /** Ej.: "Golden retriever" */
  breed: string
  /** Ej.: "3 años" */
  age: string
  photoUrl?: string
  /** Campos que llegan de la API (las mascotas de ejemplo no los tienen). */
  ageYears?: number
  gender?: string
  breedId?: number
  /** Una mascota inactiva no se puede agendar; conserva su historial. */
  active?: boolean
}

export type AppointmentStatus = 'confirmada' | 'cancelada' | 'anterior'

export interface Appointment {
  id: string
  /** Código visible, ej. "#VT-261022-01" */
  code: string
  petId: string
  serviceId: string
  vetId: string
  /** ISO local: YYYY-MM-DD */
  date: string
  /** HH:mm */
  start: string
  /** HH:mm */
  end: string
  clinic: string
  notes: string
  emailReminder: boolean
  status: AppointmentStatus
}

export interface Service {
  id: string
  name: string
  durationMin: number
  /** Importe orientativo en euros (IVA incluido). */
  price: number
}

export interface Vet {
  id: string
  name: string
}

export type NotificationKind = 'cita' | 'cuidado'

export interface AppNotification {
  id: string
  kind: NotificationKind
  icon: 'calendarClock' | 'calendarCheck' | 'edit' | 'checkCircle' | 'calendarX' | 'heart'
  title: string
  body: string
  /** Etiqueta de hora ya formateada, ej. "Hoy · 08:30" */
  timeLabel: string
  group: 'hoy' | 'semana'
  read: boolean
  action?: { label: string; to?: string; href?: string }
}

export interface Tutor {
  firstName: string
  lastName: string
  email: string
}
