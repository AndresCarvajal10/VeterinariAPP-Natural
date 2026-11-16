import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { Select } from '../../components/ui/Select'
import { useAppData } from '../../app/AppDataContext'
import { useSession } from '../../app/SessionContext'
import { ApiError } from '../../lib/api'
import { longDate } from '../../utils/date'
import type { Appointment } from '../../types'
import { cancelAppointment } from './appointmentsApi'
import styles from './CancelDialog.module.css'

interface CancelDialogProps {
  appointment: Appointment
  onClose: () => void
}

/**
 * Opciones provisionales: el diseño muestra un selector de motivo sin listar valores.
 * El backend todavía no guarda el motivo de cancelación, así que no se envía.
 */
const REASONS = ['Prefiero no indicarlo', 'Cambio de planes', 'Otro motivo']

export function CancelDialog({ appointment, onClose }: CancelDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [reason, setReason] = useState(REASONS[0])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { petById, reloadAppointments } = useAppData()
  const { tutor, clientId } = useSession()
  const pet = petById(appointment.petId, appointment.petName)

  const confirm = async () => {
    setBusy(true)
    setError('')
    try {
      await cancelAppointment(clientId, appointment.id)
      await reloadAppointments()
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos cancelar la cita.')
      setBusy(false)
    }
  }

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
              {pet.name} · {appointment.reason}
            </strong>
            {pet.breed && (
              <p className={styles.muted}>
                {pet.breed} · {pet.age}
              </p>
            )}
          </div>
        </div>
        <hr className={styles.divider} />
        <p className={styles.detail}>
          <Icon name="calendarDays" size={18} />
          {longDate(appointment.date)} · {appointment.start}–{appointment.end}
        </p>
        <p className={styles.detail}>
          <Icon name="stethoscope" size={18} />
          {[appointment.vetName, appointment.clinic].filter(Boolean).join(' · ')}
        </p>
      </div>

      <Select label="Motivo (opcional)" value={reason} onChange={(e) => setReason(e.target.value)}>
        {REASONS.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </Select>

      {/* El backend no envía correos todavía: no se promete un aviso por email. */}
      <p className={styles.mail}>
        <Icon name="calendarX" size={18} />
        El horario quedará libre. {tutor.firstName}, podrás reservar una nueva cita cuando quieras.
      </p>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.decision}>
        <Button onClick={onClose} variant="primary">
          Mantener mi cita
        </Button>
        <Button
          onClick={() => void confirm()}
          variant="secondary"
          className={styles.confirm}
          disabled={busy}
        >
          {busy ? 'Cancelando…' : 'Cancelar cita'}
        </Button>
      </div>
    </dialog>
  )
}
