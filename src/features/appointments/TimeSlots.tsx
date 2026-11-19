import { useEffect, useState } from 'react'
import { ApiError } from '../../lib/api'
import { dayNumber, weekdayLong } from '../../utils/date'
import { getAvailability, type Availability } from './appointmentsApi'
import styles from './TimeSlots.module.css'

interface TimeSlotsProps {
  /** Veterinario cuya agenda se consulta; vacío si aún no hay uno elegido. */
  vetId: string
  date: string | null
  value: string | null
  onChange: (time: string) => void
  /** Duración de la cita según el backend, cuando se conoce. */
  onDuration?: (minutes: number) => void
}

type Result = { key: string; data: Availability } | { key: string; error: string }

/**
 * Horas libres del veterinario ese día, calculadas por el backend a partir del horario de
 * atención: ya vienen sin las ocupadas ni las que han pasado.
 */
export function TimeSlots({ vetId, date, value, onChange, onDuration }: TimeSlotsProps) {
  const key = vetId && date ? `${vetId}|${date}` : ''
  const [result, setResult] = useState<Result | null>(null)

  useEffect(() => {
    if (!vetId || !date) return
    let active = true
    const k = `${vetId}|${date}`
    getAvailability(vetId, date)
      .then((data) => {
        if (!active) return
        setResult({ key: k, data })
        onDuration?.(data.minutes)
      })
      .catch(
        (error: unknown) =>
          active &&
          setResult({
            key: k,
            error: error instanceof ApiError ? error.message : 'No pudimos cargar los horarios.',
          }),
      )
    return () => {
      active = false
    }
  }, [vetId, date, onDuration])

  if (!date) return <p className={styles.hint}>Elige un día para ver los horarios.</p>
  if (!vetId) return <p className={styles.hint}>Elige un veterinario para ver sus horarios.</p>

  const current = result?.key === key ? result : null

  return (
    <div>
      <div className={styles.head}>
        <strong>
          Horarios · {weekdayLong(date)} {dayNumber(date)}
        </strong>
        <span>Hora local</span>
      </div>
      {!current ? (
        <p className={styles.hint} role="status">
          Buscando horas libres…
        </p>
      ) : 'error' in current ? (
        <p className={styles.error} role="alert">
          {current.error}
        </p>
      ) : current.data.slots.length === 0 ? (
        <p className={styles.hint}>No quedan horas libres este día con este veterinario. Prueba otro día.</p>
      ) : (
        <>
          <div className={styles.grid} role="group" aria-label="Elige una hora">
            {current.data.slots.map((time) => (
              <button
                key={time}
                type="button"
                className={styles.slot}
                aria-pressed={time === value}
                onClick={() => onChange(time)}
              >
                {time}
              </button>
            ))}
          </div>
          <p className={styles.hint}>
            Solo se muestran las horas libres · Duración de la visita: {current.data.minutes} min.
          </p>
        </>
      )}
    </div>
  )
}
