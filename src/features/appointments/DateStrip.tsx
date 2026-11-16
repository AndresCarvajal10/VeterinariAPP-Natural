import { useState } from 'react'
import { TODAY } from '../../data/mock'
import { addDays, dayNumber, isSunday, monthYear, weekdayAbbr } from '../../utils/date'
import { Icon } from '../../components/ui/Icon'
import styles from './DateStrip.module.css'

interface DateStripProps {
  value: string | null
  onChange: (iso: string) => void
}

/** Franja de 7 días con navegación semanal. Los domingos están cerrados (según el diseño). */
export function DateStrip({ value, onChange }: DateStripProps) {
  const [weekStart, setWeekStart] = useState(value && value > TODAY ? value : TODAY)
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const canGoBack = weekStart > TODAY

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
        {days.map((iso) => {
          const closed = isSunday(iso)
          return (
            <button
              key={iso}
              type="button"
              className={styles.day}
              aria-pressed={iso === value}
              disabled={closed}
              onClick={() => onChange(iso)}
            >
              <small>{weekdayAbbr(iso)}</small>
              <strong>{dayNumber(iso)}</strong>
            </button>
          )
        })}
      </div>
    </div>
  )
}
