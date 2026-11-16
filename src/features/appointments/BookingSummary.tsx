import { Card } from '../../components/ui/Card'
import { Icon, type IconName } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { useSession } from '../../app/SessionContext'
import { CLINIC } from '../../data/mock'
import { addMinutes, euros, fullDate } from '../../utils/date'
import type { Pet, Service, Vet } from '../../types'
import styles from './BookingSummary.module.css'

interface BookingSummaryProps {
  title: string
  pet: Pet
  service: Service
  vet: Vet
  date: string | null
  time: string | null
  tip: { title: string; text: string }
}

export function BookingSummary({ title, pet, service, vet, date, time, tip }: BookingSummaryProps) {
  const { tutor } = useSession()
  const rows: { icon: IconName; text: string }[] = [
    { icon: 'clipboard', text: service.name },
    { icon: 'calendar', text: date ? fullDate(date) : 'Elige un día' },
    {
      icon: 'clock',
      text: time
        ? `${time}–${addMinutes(time, service.durationMin)} · ${service.durationMin} minutos`
        : 'Elige una hora',
    },
    { icon: 'stethoscope', text: vet.name },
    { icon: 'mapPin', text: `Clínica ${CLINIC}` },
  ]

  return (
    <aside className={styles.aside}>
      <Card className={styles.summary}>
        <h2 className={styles.title}>{title}</h2>
        <div className={styles.pet}>
          <PetAvatar name={pet.name} size={64} photoUrl={pet.photoUrl} />
          <div>
            <strong>{pet.name}</strong>
            <p className={styles.muted}>
              Tu mascota · {tutor.firstName} {tutor.lastName}
            </p>
          </div>
        </div>
        <ul className={styles.rows}>
          {rows.map((row) => (
            <li key={row.icon}>
              <Icon name={row.icon} size={16} />
              {row.text}
            </li>
          ))}
        </ul>
        <div className={styles.price}>
          <span className={styles.muted}>Importe orientativo</span>
          <strong>{euros(service.price)}</strong>
        </div>
        <p className={styles.muted}>
          IVA incluido. Pago en la clínica. El importe final se confirma en consulta.
        </p>
      </Card>

      <Card tone="sand" className={styles.tip}>
        <Icon name="heartPulse" size={18} />
        <strong>{tip.title}</strong>
        <p className={styles.muted}>{tip.text}</p>
      </Card>
    </aside>
  )
}
