import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { Select } from '../../components/ui/Select'
import { useAppData } from '../../app/AppDataContext'
import { useSession } from '../../app/SessionContext'
import { serviceById, vetById } from '../../data/lookup'
import { longDate } from '../../utils/date'
import type { Appointment } from '../../types'
import styles from './CancelDialog.module.css'

interface CancelDialogProps {
  appointment: Appointment
  onClose: () => void
  onConfirm: (reason: string) => void
}

/** Opciones provisionales: el diseño muestra un selector de motivo sin listar valores. */
const REASONS = ['Prefiero no indicarlo', 'Cambio de planes', 'Otro motivo']

export function CancelDialog({ appointment, onClose, onConfirm }: CancelDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [reason, setReason] = useState(REASONS[0])
  const { petById } = useAppData()
  const { tutor } = useSession()
  const pet = petById(appointment.petId)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="cancel-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className={styles.heading}>
        <span className={styles.symbol}>
          <Icon name="calendarX" size={24} />
        </span>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Cerrar">
          <Icon name="close" size={20} />
        </button>
      </div>

      <div className={styles.intro}>
        <h2 id="cancel-title" className={styles.title}>
          ¿Quieres cancelar la cita de {pet.name}?
        </h2>
        <p className={styles.muted}>
          Entendemos que los planes cambian. Revisa los datos de la cita antes de confirmar.
        </p>
      </div>

      <div className={styles.summary}>
        <div className={styles.pet}>
          <PetAvatar name={pet.name} size={48} photoUrl={pet.photoUrl} />
          <div>
            <strong>
              {pet.name} · {serviceById(appointment.serviceId).name}
            </strong>
            <p className={styles.muted}>
              {pet.breed} · {pet.age}
            </p>
          </div>
        </div>
        <hr className={styles.divider} />
        <p className={styles.detail}>
          <Icon name="calendarDays" size={18} />
          {longDate(appointment.date)} · {appointment.start}–{appointment.end}
        </p>
        <p className={styles.detail}>
          <Icon name="stethoscope" size={18} />
          {vetById(appointment.vetId).name} · {appointment.clinic}
        </p>
      </div>

      <Select label="Motivo (opcional)" value={reason} onChange={(e) => setReason(e.target.value)}>
        {REASONS.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </Select>

      <p className={styles.mail}>
        <Icon name="mail" size={18} />
        Te avisaremos por correo a {tutor.email}.
      </p>
      <p className={styles.muted}>Podrás reservar una nueva cita cuando quieras.</p>

      <div className={styles.decision}>
        <Button onClick={onClose} variant="primary">
          Mantener mi cita
        </Button>
        <Button onClick={() => onConfirm(reason)} variant="secondary" className={styles.confirm}>
          Cancelar cita
        </Button>
      </div>
    </dialog>
  )
}
