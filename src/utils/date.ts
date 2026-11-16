/** Las fechas son ISO locales (YYYY-MM-DD). Se operan en UTC para evitar desfases horarios. */

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

const fmt = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', ...options }).format(toDate(iso))

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const addDays = (iso: string, days: number) => {
  const d = toDate(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export const isSunday = (iso: string) => toDate(iso).getUTCDay() === 0

/** Lunes de la semana de la fecha dada. */
export const mondayOf = (iso: string) => addDays(iso, -((toDate(iso).getUTCDay() + 6) % 7))

/** "Jue, 22 oct 2026" */
export const shortDate = (iso: string) =>
  cap(fmt(iso, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '').replace(',', ', '))
    .replace(/\s+/g, ' ')

/** "jueves, 22 oct 2026" */
export const longDate = (iso: string) =>
  fmt(iso, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '')

/** "Lunes, 26 octubre 2026" */
export const fullDate = (iso: string) =>
  cap(fmt(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', ','))

/** "jueves, 22 de octubre" */
export const dayAndMonth = (iso: string) =>
  fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' })

/** "Octubre de 2026" */
export const monthYear = (iso: string) => cap(fmt(iso, { month: 'long', year: 'numeric' }))

/** "OCT" */
export const monthAbbr = (iso: string) => fmt(iso, { month: 'short' }).replace('.', '').toUpperCase()

export const dayNumber = (iso: string) => toDate(iso).getUTCDate()

/** "Jue" */
export const weekdayAbbr = (iso: string) => cap(fmt(iso, { weekday: 'short' }).replace('.', ''))

/** "Lunes" */
export const weekdayLong = (iso: string) => cap(fmt(iso, { weekday: 'long' }))

/** Suma minutos a una hora HH:mm. */
export const addMinutes = (time: string, minutes: number) => {
  const [h, m] = time.split(':').map(Number)
  const total = h * 60 + m + minutes
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export const euros = (value: number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value)

const pad = (n: number) => String(n).padStart(2, '0')

/** Fecha de hoy en la zona horaria del navegador, como YYYY-MM-DD. */
export const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Hora actual como HH:mm. */
export const nowTime = () => {
  const d = new Date()
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** YYYY-MM-DD → yyyyMMdd (formato que espera el backend). */
export const toApiDate = (iso: string) => iso.replace(/-/g, '')

/** HH:mm → HHmmss (formato que espera el backend). */
export const toApiTime = (time: string) => `${time.replace(':', '')}00`

/** Fecha que devuelve el backend ("2026-11-20" o con hora) → YYYY-MM-DD. */
export const fromApiDate = (value: string) => value.slice(0, 10)

/** "14:30:00" → "14:30". */
export const fromApiTime = (value: string) => value.slice(0, 5)
