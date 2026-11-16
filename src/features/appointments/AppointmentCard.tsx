import { useAppData } from '../../app/AppDataContext'
import { useSession } from '../../app/SessionContext'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { serviceById, vetById } from '../../data/lookup'
import { shortDate } from '../../utils/date'
import type { Appointment } from '../../types'
import styles from './AppointmentCard.module.css'

interface AppointmentCardProps {
  appointment: Appointment
  onCancel: (appointment: Appointment) => void
}

const statusBadge = {
  confirmada: { tone: 'success', label: 'Confirmada' },
  cancelada: { tone: 'danger', label: 'Cancelada' },
  anterior: { tone: 'neutral', label: 'Realizada' },
} as const

export function AppointmentCard({ appointment, onCancel }: AppointmentCardProps) {
  const { petById } = useAppData()
  const { tutor } = useSession()
  const pet = petById(appointment.petId)
  const badge = statusBadge[appointment.status]
  const editable = appointment.status === 'confirmada'

  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <PetAvatar name={pet.name} size={40} photoUrl={pet.photoUrl} />
        <div className={styles.identity}>
          <h3 className={styles.title}>
            {pet.name} · {serviceById(appointment.serviceId).name}
          </h3>
          <p className={styles.muted}>
            {pet.breed} · {pet.age} · {vetById(appointment.vetId).name}
          </p>
        </div>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </div>

      <ul className={styles.details}>
        <li>
          <Icon name="calendar" size={16} />
          {shortDate(appointment.date)}
        </li>
        <li>
          <Icon name="clock" size={16} />
          {appointment.start}–{appointment.end}
        </li>
        <li>
          <Icon name="mapPin" size={16} />
          {appointment.clinic}
        </li>
      </ul>

      <div className={styles.foot}>
        <span className={styles.muted}>
          {appointment.code} · Tutor: {tutor.firstName} {tutor.lastName}
        </span>
        {editable && (
          <div className={styles.actions}>
            <ButtonLink to={`/mis-citas/${appointment.id}/modificar`} variant="secondary" icon="edit">
              Modificar cita
            </ButtonLink>
            <Button variant="dangerText" onClick={() => onCancel(appointment)}>
              Cancelar cita
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}
