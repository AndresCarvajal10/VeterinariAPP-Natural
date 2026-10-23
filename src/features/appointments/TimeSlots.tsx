import { TIME_SLOTS, UNAVAILABLE_SLOTS } from '../../data/mock'
import { weekdayLong, dayNumber } from '../../utils/date'
import styles from './TimeSlots.module.css'

interface TimeSlotsProps {
  date: string | null
  value: string | null
  onChange: (time: string) => void
}

export function TimeSlots({ date, value, onChange }: TimeSlotsProps) {
  if (!date) {
    return <p className={styles.hint}>Elige un día para ver los horarios disponibles.</p>
  }

  return (
    <div>
      <div className={styles.head}>
        <strong>
          Horarios disponibles · {weekdayLong(date)} {dayNumber(date)}
        </strong>
        <span>Hora de Madrid</span>
      </div>
      <div className={styles.grid} role="group" aria-label="Elige una hora">
        {TIME_SLOTS.map((time) => {
          const unavailable = UNAVAILABLE_SLOTS.includes(time)
          return (
            <button
              key={time}
              type="button"
              className={styles.slot}
              aria-pressed={time === value}
              disabled={unavailable}
              onClick={() => onChange(time)}
            >
              {time}
            </button>
          )
        })}
      </div>
      <p className={styles.hint}>
        Los horarios no disponibles aparecen desactivados. Domingo: cerrado.
      </p>
    </div>
  )
}
