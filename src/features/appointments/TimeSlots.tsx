import { addMinutes, dayNumber, nowTime, todayIso, weekdayLong } from '../../utils/date'
import { APPOINTMENT_MINUTES } from './appointmentsApi'
import styles from './TimeSlots.module.css'

interface TimeSlotsProps {
  date: string | null
  value: string | null
  onChange: (time: string) => void
}

/** Franjas de 30 minutos dentro del horario de la clínica (9:00 a 20:00). */
const SLOTS = Array.from({ length: 22 }, (_, i) => addMinutes('09:00', i * APPOINTMENT_MINUTES))

export function TimeSlots({ date, value, onChange }: TimeSlotsProps) {
  if (!date) {
    return <p className={styles.hint}>Elige un día para ver los horarios.</p>
  }

  // Hoy solo se ofrecen las horas que aún no han pasado (el backend rechaza las pasadas).
  const now = date === todayIso() ? nowTime() : null

  return (
    <div>
      <div className={styles.head}>
        <strong>
          Horarios · {weekdayLong(date)} {dayNumber(date)}
        </strong>
        <span>Hora local</span>
      </div>
      <div className={styles.grid} role="group" aria-label="Elige una hora">
        {SLOTS.map((time) => (
          <button
            key={time}
            type="button"
            className={styles.slot}
            aria-pressed={time === value}
            disabled={now !== null && time <= now}
            onClick={() => onChange(time)}
          >
            {time}
          </button>
        ))}
      </div>
      <p className={styles.hint}>
        Si el veterinario ya tiene ocupado ese horario, te avisaremos al confirmar. Domingo: cerrado.
      </p>
    </div>
  )
}
