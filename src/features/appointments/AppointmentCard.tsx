import { useAppData } from '../../app/AppDataContext'
import { useSession } from '../../app/SessionContext'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { shortDate, todayIso } from '../../utils/date'
import type { Appointment } from '../../types'
import { isUpcoming, STATUS_BADGE } from './status'
import styles from './AppointmentCard.module.css'

interface AppointmentCardProps {
  appointment: Appointment
  onCancel: (appointment: Appointment) => void
}

export function AppointmentCard({ appointment, onCancel }: AppointmentCardProps) {
  const { petById } = useAppData()
  const { tutor } = useSession()
  const pet = petById(appointment.petId, appointment.petName)
  const badge = STATUS_BADGE[appointment.status]
  const editable = isUpcoming(appointment, todayIso())
  const petInfo = [pet.breed, pet.age, appointment.vetName].filter(Boolean).join(' · ')

  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <PetAvatar name={pet.name} size={40} photoUrl={pet.photoUrl} />
        <div className={styles.identity}>
          <h3 className={styles.title}>
            {pet.name} · {appointment.reason}
          </h3>
          {petInfo && <p className={styles.muted}>{petInfo}</p>}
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

      {appointment.status === 'cancelada' && appointment.cancelReason && (
        <p className={styles.muted}>Motivo de la cancelación: {appointment.cancelReason}</p>
      )}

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
