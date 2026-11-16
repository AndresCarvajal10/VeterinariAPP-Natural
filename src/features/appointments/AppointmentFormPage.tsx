import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAppData } from '../../app/AppDataContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Banner } from '../../components/ui/Banner'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Checkbox } from '../../components/ui/Checkbox'
import { Icon } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { Select } from '../../components/ui/Select'
import { Textarea } from '../../components/ui/Textarea'
import { useSession } from '../../app/SessionContext'
import { serviceById, vetById } from '../../data/lookup'
import { CLINIC, services, vets } from '../../data/mock'
import { PetsStatusCard } from '../pets/PetsStatusCard'
import { addMinutes, longDate } from '../../utils/date'
import type { Appointment } from '../../types'
import { BookingSummary } from './BookingSummary'
import { DateStrip } from './DateStrip'
import { TimeSlots } from './TimeSlots'
import styles from './AppointmentFormPage.module.css'

/** Reserva (sin `appointment`) o modificación (con `appointment`) de una cita. */
export function AppointmentFormPage() {
  const { id } = useParams()
  const { appointments, pets, petsStatus } = useAppData()

  // Para reservar hace falta al menos una mascota activa.
  if (petsStatus !== 'ready' || (!id && pets.length === 0)) {
    return (
      <>
        <PageHeader
          breadcrumb={[{ label: 'Mis citas', to: '/mis-citas' }, { label: 'Nueva reserva' }]}
          title="Un momento para su bienestar."
        />
        <PetsStatusCard emptyText="Para reservar una cita, primero añade a tu mascota." />
      </>
    )
  }

  if (!id) return <AppointmentForm />
  const appointment = appointments.find((a) => a.id === id && a.status === 'confirmada')
  if (!appointment) return <Navigate to="/mis-citas" replace />
  return <AppointmentForm key={appointment.id} appointment={appointment} />
}

function AppointmentForm({ appointment }: { appointment?: Appointment }) {
  const navigate = useNavigate()
  const { addAppointment, updateAppointment, pets, petById } = useAppData()
  const { tutor } = useSession()
  const editing = Boolean(appointment)

  const [petId, setPetId] = useState(appointment?.petId ?? pets[0].id)
  const [serviceId, setServiceId] = useState(appointment?.serviceId ?? services[0].id)
  const [vetId, setVetId] = useState(appointment?.vetId ?? vets[0].id)
  const [date, setDate] = useState<string | null>(appointment?.date ?? null)
  const [time, setTime] = useState<string | null>(appointment?.start ?? null)
  const [notes, setNotes] = useState(appointment?.notes ?? '')
  const [emailReminder, setEmailReminder] = useState(appointment?.emailReminder ?? true)

  const pet = petById(petId)
  const service = serviceById(serviceId)
  const ready = date !== null && time !== null

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!date || !time) return
    const data = {
      petId,
      serviceId,
      vetId,
      date,
      start: time,
      end: addMinutes(time, service.durationMin),
      notes,
      emailReminder,
    }
    if (appointment) updateAppointment(appointment.id, data)
    else addAppointment({ ...data, clinic: CLINIC })
    navigate('/mis-citas')
  }

  const originalPet = appointment ? petById(appointment.petId) : null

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
            ? `Modifica la visita de ${originalPet!.name} y revisa los nuevos detalles antes de guardar.`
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
            Cita actual de {originalPet!.name}: {longDate(appointment.date)} · {appointment.start}–
            {appointment.end} · {serviceById(appointment.serviceId).name} con la{' '}
            {vetById(appointment.vetId).name}.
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
              {pets.map((p) => (
                <label key={p.id} className={styles.petChoice}>
                  <input
                    type="radio"
                    name="pet"
                    value={p.id}
                    checked={p.id === petId}
                    onChange={() => setPetId(p.id)}
                  />
                  <PetAvatar name={p.name} size={44} photoUrl={p.photoUrl} />
                  <span className={styles.petText}>
                    <strong>{p.name}</strong>
                    <small>
                      {p.breed} · {p.age}
                    </small>
                  </span>
                  <span className={styles.radio}>
                    <Icon name="checkCircle" size={20} />
                  </span>
                </label>
              ))}
            </div>
            <div className={styles.row}>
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
              <Select
                label="Veterinario/a *"
                value={vetId}
                onChange={(e) => setVetId(e.target.value)}
              >
                {vets.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </Select>
            </div>
            <p className={styles.hint}>
              Solo puedes reservar para tus mascotas · Duración de la visita: {service.durationMin}{' '}
              min.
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
            <TimeSlots date={date} value={time} onChange={setTime} />
          </Card>

          <Card className={styles.section}>
            <Textarea
              label="¿Qué te gustaría contarnos? (opcional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <Checkbox
              checked={emailReminder}
              onChange={(e) => setEmailReminder(e.target.checked)}
            >
              Recibir confirmación y recordatorio por correo electrónico.
            </Checkbox>
          </Card>
        </div>

        <BookingSummary
          title={editing ? 'Así quedaría tu cita' : 'Tu próxima visita'}
          pet={pet}
          service={service}
          vet={vetById(vetId)}
          date={date}
          time={time}
          tip={
            editing
              ? {
                  title: 'El mismo cuidado, a otra hora.',
                  text: 'La cita original se mantiene hasta que guardes los cambios. Te enviaremos la nueva confirmación.',
                }
              : {
                  title: 'Una visita sin prisas.',
                  text: `Trae su cartilla sanitaria y llega 10 minutos antes para que ${pet.name} pueda adaptarse al entorno.`,
                }
          }
        />
      </div>

      <Card className={styles.bar}>
        <span className={styles.barNote}>
          {editing
            ? `Los cambios se aplicarán solo a la cita de ${originalPet!.name}.`
            : `Confirmación para ${tutor.email} · Sin pago online`}
        </span>
        <div className={styles.barActions}>
          <ButtonLink to="/mis-citas" variant="secondary">
            {editing ? 'Descartar cambios' : 'Volver a mis citas'}
          </ButtonLink>
          <Button type="submit" icon="check" disabled={!ready}>
            {editing ? 'Guardar cambios' : 'Confirmar reserva'}
          </Button>
        </div>
      </Card>
    </form>
  )
}
