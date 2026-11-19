import { useState } from 'react'
import { addDays, dayNumber, monthYear, todayIso, weekdayAbbr } from '../../utils/date'
import { Icon } from '../../components/ui/Icon'
import styles from './DateStrip.module.css'

interface DateStripProps {
  value: string | null
  onChange: (iso: string) => void
}

/** Franja de 7 días con navegación semanal. Qué días se atiende lo decide el horario del backend. */
export function DateStrip({ value, onChange }: DateStripProps) {
  const today = todayIso()
  const [weekStart, setWeekStart] = useState(value && value > today ? value : today)
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const canGoBack = weekStart > today

  return (
    <div>
      <div className={styles.head}>
        <strong>{monthYear(weekStart)}</strong>
        <div className={styles.nav}>
          <button
            type="button"
            aria-label="Semana anterior"
            disabled={!canGoBack}
            onClick={() => setWeekStart(addDays(weekStart, -7))}
          >
            <Icon name="chevronLeft" size={18} />
          </button>
          <button
            type="button"
            aria-label="Semana siguiente"
            onClick={() => setWeekStart(addDays(weekStart, 7))}
          >
            <Icon name="chevronRight" size={18} />
          </button>
        </div>
      </div>

      <div className={styles.days} role="group" aria-label="Elige un día">
        {days.map((iso) => (
          <button
            key={iso}
            type="button"
            className={styles.day}
            aria-pressed={iso === value}
            onClick={() => onChange(iso)}
          >
            <small>{weekdayAbbr(iso)}</small>
            <strong>{dayNumber(iso)}</strong>
          </button>
        ))}
      </div>
    </div>
  )
}
