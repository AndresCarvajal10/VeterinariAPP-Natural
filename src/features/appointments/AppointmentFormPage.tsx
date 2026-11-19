import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAppData } from '../../app/AppDataContext'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Banner } from '../../components/ui/Banner'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { Select } from '../../components/ui/Select'
import { Textarea } from '../../components/ui/Textarea'
import { services } from '../../data/mock'
import { ApiError } from '../../lib/api'
import { longDate, todayIso } from '../../utils/date'
import type { Appointment, Pet, Vet } from '../../types'
import { PetsStatusCard } from '../pets/PetsStatusCard'
import { APPOINTMENT_MINUTES, listVets, rescheduleAppointment, scheduleAppointment } from './appointmentsApi'
import { BookingSummary } from './BookingSummary'
import { DateStrip } from './DateStrip'
import { isUpcoming } from './status'
import { TimeSlots } from './TimeSlots'
import styles from './AppointmentFormPage.module.css'

const MAX_NOTES = 200

/** Reserva (`/reservar`) o reprogramación (`/mis-citas/:id/modificar`) de una cita. */
export function AppointmentFormPage() {
  const { id } = useParams()
  const { appointments, appointmentsStatus, pets, petsStatus } = useAppData()

  const header = (
    <PageHeader
      breadcrumb={[
        { label: 'Mis citas', to: '/mis-citas' },
        { label: id ? 'Modificar cita' : 'Nueva reserva' },
      ]}
      title={id ? 'Los planes cambian. Sus cuidados siguen.' : 'Un momento para su bienestar.'}
    />
  )

  // Para reservar hace falta al menos una mascota activa.
  if (petsStatus !== 'ready' || (!id && pets.length === 0)) {
    return (
      <>
        {header}
        <PetsStatusCard emptyText="Para reservar una cita, primero añade a tu mascota." />
      </>
    )
  }

  if (!id) return <AppointmentForm />

  if (appointmentsStatus !== 'ready') {
    return (
      <>
        {header}
        <Card role="status">
          {appointmentsStatus === 'loading' ? 'Cargando tu cita…' : 'No pudimos cargar tu cita.'}
        </Card>
      </>
    )
  }
  // Solo se pueden reprogramar las citas pendientes de hoy en adelante.
  const appointment = appointments.find((a) => a.id === id && isUpcoming(a, todayIso()))
  if (!appointment) return <Navigate to="/mis-citas" replace />
  return <AppointmentForm key={appointment.id} appointment={appointment} />
}

function AppointmentForm({ appointment }: { appointment?: Appointment }) {
  const navigate = useNavigate()
  const { pets, petById, reloadAppointments } = useAppData()
  const { tutor, clientId } = useSession()
  const editing = Boolean(appointment)

  const [vets, setVets] = useState<Vet[]>([])
  const [vetsError, setVetsError] = useState('')
  // Al reprogramar se respeta la mascota de la cita aunque no se conozca (petId vacío).
  const [petId, setPetId] = useState(appointment ? appointment.petId : pets[0].id)
  const [serviceId, setServiceId] = useState(services[0].id)
  const [vetId, setVetId] = useState<string | null>(null)
  const [date, setDate] = useState<string | null>(appointment?.date ?? null)
  // Al reprogramar se elige una hora nueva entre las libres (la actual está ocupada por la propia cita).
  const [time, setTime] = useState<string | null>(null)
  const [minutes, setMinutes] = useState(APPOINTMENT_MINUTES)
  const onDuration = useCallback((m: number) => setMinutes(m), [])
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    listVets(clientId)
      .then(setVets)
      .catch((error: unknown) =>
        setVetsError(
          error instanceof ApiError ? error.message : 'No pudimos cargar los veterinarios.',
        ),
      )
  }, [clientId])

  // Al reprogramar se preselecciona el veterinario de la cita. Si la cita no tiene uno, o ya no
  // está en la lista de activos, se ofrece "mantener el actual" con valor '' (no se envía
  // medicoId). Al reservar, se propone el primero de la lista.
  const currentVetListed = Boolean(appointment?.vetId && vets.some((v) => v.id === appointment.vetId))
  const offerKeepVet = editing && !currentVetListed
  const selectedVetId =
    vetId ?? (appointment ? (currentVetListed ? appointment.vetId : '') : (vets[0]?.id ?? ''))
  const vetName =
    vets.find((v) => v.id === selectedVetId)?.name ??
    (appointment ? appointment.vetName || 'El mismo veterinario' : '')

  const pet: Pet = petById(petId, appointment?.petName)
  const service = services.find((s) => s.id === serviceId) ?? services[0]
  const reason = appointment
    ? appointment.reason
    : notes.trim()
      ? `${service.name}: ${notes.trim()}`
      : service.name
  const price = appointment
    ? services.find((s) => appointment.reason.startsWith(s.name))?.price
    : service.price
  const ready = date !== null && time !== null && (editing || selectedVetId !== '') && !saving

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!date || !time || (!editing && !selectedVetId)) return
    setSaving(true)
    setFormError('')
    try {
      if (appointment) {
        await rescheduleAppointment(appointment.id, {
          vetId: selectedVetId || undefined,
          date,
          time,
        })
      } else {
        await scheduleAppointment(clientId, { petId, vetId: selectedVetId, reason, date, time })
      }
      await reloadAppointments()
      navigate('/mis-citas')
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : 'No pudimos guardar la cita. Inténtalo de nuevo.',
      )
      setSaving(false)
    }
  }

  const choosablePets = appointment ? [pet] : pets

  return (
    <form onSubmit={handleSubmit}>
      <PageHeader
        breadcrumb={[
          { label: 'Mis citas', to: '/mis-citas' },
          { label: editing ? 'Modificar cita' : 'Nueva reserva' },
        ]}
        title={editing ? 'Los planes cambian. Sus cuidados siguen.' : 'Un momento para su bienestar.'}
        subtitle={
          editing
            ? `Elige un nuevo momento para la visita de ${pet.name} y revisa los detalles antes de guardar.`
            : 'Elige su cuidado y encuentra un horario que os venga bien.'
        }
        action={
          <ButtonLink to="/mis-citas" variant="secondary" icon="arrowLeft">
            Volver a mis citas
          </ButtonLink>
        }
      />

      {appointment && (
        <div className={styles.banner}>
          <Banner icon="calendarClock" aside={appointment.code}>
            Cita actual de {pet.name}: {longDate(appointment.date)} · {appointment.start}–
            {appointment.end} · {appointment.reason}
            {appointment.vetName && ` con ${appointment.vetName}`}.
          </Banner>
        </div>
      )}

      <div className={styles.layout}>
        <div className={styles.main}>
          <Card className={styles.section}>
            <h2 className={styles.heading}>
              <span className={styles.step}>1</span> ¿Para quién es la cita?
            </h2>
            <div className={styles.pets} role="radiogroup" aria-label="Mascota">
              {choosablePets.map((p) => (
                <label key={p.id} className={styles.petChoice}>
                  <input
                    type="radio"
                    name="pet"
                    value={p.id}
                    checked={p.id === petId}
                    disabled={editing}
                    onChange={() => setPetId(p.id)}
                  />
                  <PetAvatar name={p.name} size={44} photoUrl={p.photoUrl} />
                  <span className={styles.petText}>
                    <strong>{p.name}</strong>
                    {p.breed && (
                      <small>
                        {p.breed} · {p.age}
                      </small>
                    )}
                  </span>
                  <span className={styles.radio}>
                    <Icon name="checkCircle" size={20} />
                  </span>
                </label>
              ))}
            </div>
            <div className={styles.row}>
              {editing ? (
                <div className={styles.fixedField}>
                  <span>Motivo</span>
                  <strong>{appointment?.reason}</strong>
                </div>
              ) : (
                <Select
                  label="Servicio *"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              )}
              <div>
                <Select
                  label="Veterinario/a *"
                  value={selectedVetId}
                  disabled={vets.length === 0 && !editing}
                  onChange={(e) => {
                    setVetId(e.target.value)
                    setTime(null)
                  }}
                >
                  {offerKeepVet ? (
                    <option value="">
                      Mantener {appointment?.vetName || 'el veterinario actual'}
                    </option>
                  ) : (
                    vets.length === 0 && (
                      <option value="">{vetsError ? 'No disponible' : 'Cargando…'}</option>
                    )
                  )}
                  {vets.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </Select>
                {vetsError && (
                  <p className={styles.fieldError} role="alert">
                    {vetsError}
                  </p>
                )}
              </div>
            </div>
            <p className={styles.hint}>
              {editing
                ? 'La mascota y el motivo no se pueden cambiar. Si lo necesitas, cancela esta cita y reserva una nueva.'
                : `Solo puedes reservar para tus mascotas activas · Duración de la visita: ${minutes} min.`}
            </p>
          </Card>

          <Card className={styles.section}>
            <h2 className={styles.heading}>
              <span className={styles.step}>2</span>{' '}
              {editing ? 'Elige un nuevo momento' : 'Elige cuándo venir'}
            </h2>
            <DateStrip
              value={date}
              onChange={(iso) => {
                setDate(iso)
                setTime(null)
              }}
            />
            <TimeSlots
              vetId={selectedVetId || appointment?.vetId || ''}
              date={date}
              value={time}
              onChange={setTime}
              onDuration={onDuration}
            />
          </Card>

          {!editing && (
            <Card className={styles.section}>
              <Textarea
                label="¿Qué te gustaría contarnos? (opcional)"
                value={notes}
                maxLength={MAX_NOTES}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Card>
          )}
        </div>

        <BookingSummary
          title={editing ? 'Así quedaría tu cita' : 'Tu próxima visita'}
          pet={pet}
          reason={reason}
          vetName={vetName}
          date={date}
          time={time}
          price={price}
          minutes={minutes}
          tip={
            editing
              ? {
                  title: 'El mismo cuidado, a otra hora.',
                  text: 'La cita original se mantiene hasta que guardes los cambios.',
                }
              : {
                  title: 'Una visita sin prisas.',
                  text: `Trae su cartilla sanitaria y llega 10 minutos antes para que ${pet.name} pueda adaptarse al entorno.`,
                }
          }
        />
      </div>

      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <Card className={styles.bar}>
        <span className={styles.barNote}>
          {editing
            ? `Los cambios se aplicarán solo a la cita de ${pet.name}.`
            : `Reserva a nombre de ${tutor.firstName} ${tutor.lastName} · Sin pago online`}
        </span>
        <div className={styles.barActions}>
          <ButtonLink to="/mis-citas" variant="secondary">
            {editing ? 'Descartar cambios' : 'Volver a mis citas'}
          </ButtonLink>
          <Button type="submit" icon="check" disabled={!ready}>
            {saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Confirmar reserva'}
          </Button>
        </div>
      </Card>
    </form>
  )
}
