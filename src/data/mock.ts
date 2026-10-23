import type { AppNotification, Appointment, Pet, Service, Tutor, Vet } from '../types'

/** Datos de ejemplo tomados del diseño. Sustituir por la API cuando exista. */

/** "Hoy" del diseño: jueves 22 de octubre de 2026. */
export const TODAY = '2026-10-22'

export const CLINIC = 'Vetalia · Madrid Centro'
export const CLINIC_PHONE = '910 234 567'
export const CLINIC_HOURS = 'L–V, de 9:00 a 20:00'

export const tutor: Tutor = {
  firstName: 'Laura',
  lastName: 'Sánchez',
  email: 'laura.sanchez@email.es',
}

export const pets: Pet[] = [
  { id: 'luna', name: 'Luna', breed: 'Golden retriever', age: '3 años' },
  { id: 'nube', name: 'Nube', breed: 'Gato europeo', age: '2 años' },
]

export const services: Service[] = [
  { id: 'revision', name: 'Revisión general', durationMin: 30, price: 35 },
  { id: 'vacuna', name: 'Vacunación anual', durationMin: 30, price: 45 },
]

export const vets: Vet[] = [{ id: 'ana-ruiz', name: 'Dra. Ana Ruiz' }]

/** Franjas ofrecidas por el diseño (cada 30 min). */
export const TIME_SLOTS = ['10:00', '10:30', '11:00', '11:30', '12:00', '12:30']

/** Horas no disponibles en el diseño (aparecen tachadas). */
export const UNAVAILABLE_SLOTS = ['10:00']

export const initialAppointments: Appointment[] = [
  {
    id: 'a1',
    code: '#VT-261022-01',
    petId: 'luna',
    serviceId: 'vacuna',
    vetId: 'ana-ruiz',
    date: '2026-10-22',
    start: '10:30',
    end: '11:00',
    clinic: CLINIC,
    notes: 'Traeré su cartilla de vacunación.',
    emailReminder: true,
    status: 'confirmada',
  },
  {
    id: 'a2',
    code: '#VT-261026-02',
    petId: 'nube',
    serviceId: 'revision',
    vetId: 'ana-ruiz',
    date: '2026-10-26',
    start: '11:30',
    end: '12:00',
    clinic: CLINIC,
    notes: 'Quiero revisar el peso y la alimentación de Nube.',
    emailReminder: true,
    status: 'confirmada',
  },
]

export const initialNotifications: AppNotification[] = [
  {
    id: 'n1',
    kind: 'cita',
    icon: 'calendarClock',
    title: 'Hoy cuidamos de Luna',
    body: 'Te esperamos hoy, 22 oct, a las 10:30 para su vacunación anual con la Dra. Ana Ruiz. Recuerda traer su cartilla.',
    timeLabel: 'Hoy · 08:30',
    group: 'hoy',
    read: false,
    action: { label: 'Ver mi cita', to: '/mis-citas' },
  },
  {
    id: 'n2',
    kind: 'cita',
    icon: 'calendarCheck',
    title: 'La cita de Nube está confirmada',
    body: 'Lunes, 26 oct · 11:30–12:00 · Revisión general con la Dra. Ana Ruiz en Vetalia Madrid Centro.',
    timeLabel: 'Hoy · 08:15',
    group: 'hoy',
    read: false,
    action: { label: 'Ver mi cita', to: '/mis-citas' },
  },
  {
    id: 'n3',
    kind: 'cuidado',
    icon: 'edit',
    title: 'Todo listo para su vacunación',
    body: 'Antes de venir con Luna, revisa que llevas su cartilla sanitaria. Si tienes alguna duda, estamos a una llamada.',
    timeLabel: 'Hoy · 08:00',
    group: 'hoy',
    read: false,
    action: { label: 'Contactar con mi clínica', href: 'tel:910234567' },
  },
  {
    id: 'n4',
    kind: 'cita',
    icon: 'checkCircle',
    title: 'Tu reserva para Luna, confirmada',
    body: 'Jueves, 22 oct · 10:30–11:00 · Vacunación anual con la Dra. Ana Ruiz. Te hemos enviado los detalles por correo.',
    timeLabel: '21 oct · 16:20',
    group: 'semana',
    read: true,
    action: { label: 'Ver mi cita', to: '/mis-citas' },
  },
  {
    id: 'n5',
    kind: 'cita',
    icon: 'calendarX',
    title: 'La cita anterior de Nube se ha cancelado',
    body: 'La revisión del 19 oct a las 17:00 quedó cancelada a petición tuya. Tu nueva cita es el 26 oct a las 11:30.',
    timeLabel: '20 oct · 12:10',
    group: 'semana',
    read: true,
    action: { label: 'Ver mis citas', to: '/mis-citas' },
  },
  {
    id: 'n6',
    kind: 'cuidado',
    icon: 'heart',
    title: 'Bienvenida a tu espacio, Laura',
    body: 'Luna y Nube ya están vinculadas a tu cuenta. Aquí encontrarás sus próximas citas y recordatorios, solo para ti.',
    timeLabel: '19 oct · 09:00',
    group: 'semana',
    read: true,
  },
]
