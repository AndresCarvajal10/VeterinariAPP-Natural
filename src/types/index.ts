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

/** Estados de la tabla estado_cita del backend. */
export type AppointmentStatus =
  | 'programada'
  | 'confirmada'
  | 'reprogramada'
  | 'atendida'
  | 'no-asistio'
  | 'cancelada'

export interface Appointment {
  id: string
  /** Código visible, ej. "#VT-261022-15" */
  code: string
  petId: string
  /** Nombre de la mascota según la cita (sirve si la mascota no está en la lista del cliente). */
  petName: string
  /** Motivo de la cita (campo `descripcion` del backend). */
  reason: string
  /** Vacíos si la cita no tiene veterinario asignado. */
  vetId: string
  vetName: string
  /** ISO local: YYYY-MM-DD */
  date: string
  /** HH:mm */
  start: string
  /** HH:mm */
  end: string
  clinic: string
  status: AppointmentStatus
  /** Motivo indicado al cancelar, si lo hay. */
  cancelReason?: string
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
  icon:
    | 'calendarClock'
    | 'calendarCheck'
    | 'calendarPlus'
    | 'edit'
    | 'checkCircle'
    | 'calendarX'
    | 'heart'
    | 'shield'
  title: string
  body: string
  /** Etiqueta de hora ya formateada, ej. "Hoy · 08:30" */
  timeLabel: string
  /** avisos: guardados por el backend; hoy: citas de hoy; proximas: próximas citas; recientes: cambios pasados. */
  group: 'avisos' | 'hoy' | 'proximas' | 'recientes'
  read: boolean
  action?: { label: string; to?: string; href?: string }
}

export interface Tutor {
  firstName: string
  lastName: string
  email: string
}
