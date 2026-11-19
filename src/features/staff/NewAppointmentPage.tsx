import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { Select } from '../../components/ui/Select'
import { Textarea } from '../../components/ui/Textarea'
import { services } from '../../data/mock'
import { ApiError } from '../../lib/api'
import type { Pet, Vet } from '../../types'
import { addMinutes, longDate } from '../../utils/date'
import { APPOINTMENT_MINUTES, listVets, scheduleAppointment } from '../appointments/appointmentsApi'
import { DateStrip } from '../appointments/DateStrip'
import { TimeSlots } from '../appointments/TimeSlots'
import formStyles from '../appointments/AppointmentFormPage.module.css'
import { listPets } from '../pets/petsApi'
import { getProfile } from '../profile/profileApi'
import { clientName, searchClients, type Client } from './clientsApi'
import styles from './NewAppointmentPage.module.css'

const MAX_NOTES = 200
const SEARCH_DELAY_MS = 300
const MAX_RESULTS = 20

const errorText = (error: unknown, fallback: string) =>
  error instanceof ApiError ? error.message : fallback

/** Recepción: el personal agenda una cita para un tutor y una de sus mascotas. */
export function NewAppointmentPage() {
  const navigate = useNavigate()
  const { user, clientId: staffId } = useSession()
  const [searchParams] = useSearchParams()
  // Desde la ficha de un tutor se llega con ?tutor=id y el tutor ya elegido.
  const presetClientId = Number(searchParams.get('tutor')) || null

  const [query, setQuery] = useState('')
  const [clients, setClients] = useState<Client[] | null>(null)
  const [searchError, setSearchError] = useState('')
  const [client, setClient] = useState<Client | null>(null)

  const [pets, setPets] = useState<Pet[] | null>(null)
  const [petsError, setPetsError] = useState('')
  const [petId, setPetId] = useState('')

  const [vets, setVets] = useState<Vet[]>([])
  const [vetId, setVetId] = useState<string | null>(null)
  const [serviceId, setServiceId] = useState(services[0].id)
  const [notes, setNotes] = useState('')
  const [date, setDate] = useState<string | null>(null)
  const [time, setTime] = useState<string | null>(null)
  const [minutes, setMinutes] = useState(APPOINTMENT_MINUTES)
  const onDuration = useCallback((m: number) => setMinutes(m), [])
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Búsqueda de tutores con una pequeña espera mientras se escribe.
  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      searchClients(query)
        .then((list) => active && setClients(list))
        .catch((error: unknown) => active && setSearchError(errorText(error, 'No pudimos buscar tutores.')))
    }, SEARCH_DELAY_MS)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [query])

  useEffect(() => {
    if (!presetClientId) return
    getProfile(presetClientId)
      .then((c) => setClient(c))
      .catch(() => setClient(null))
  }, [presetClientId])

  useEffect(() => {
    listVets(staffId)
      .then(setVets)
      .catch(() => setVets([]))
  }, [staffId])

  // Mascotas activas del tutor elegido.
  useEffect(() => {
    if (!client) return
    let active = true
    listPets(client.clienteId)
      .then((list) => {
        if (!active) return
        const activePets = list.filter((p) => p.active !== false)
        setPets(activePets)
        setPetId(activePets[0]?.id ?? '')
      })
      .catch((error: unknown) => active && setPetsError(errorText(error, 'No pudimos cargar sus mascotas.')))
    return () => {
      active = false
    }
  }, [client])

  const chooseClient = (c: Client | null) => {
    setClient(c)
    setPets(null)
    setPetsError('')
    setPetId('')
    setFormError('')
  }

  // Un veterinario agenda por defecto en su propia agenda (se reconoce por su nombre).
  const ownVetId = vets.find((v) => v.name === `${user.name} ${user.lastName}`)?.id
  const selectedVetId = vetId ?? ownVetId ?? vets[0]?.id ?? ''
  const service = services.find((s) => s.id === serviceId) ?? services[0]
  const reason = notes.trim() ? `${service.name}: ${notes.trim()}` : service.name
  const pet = pets?.find((p) => p.id === petId)
  const ready = Boolean(client && pet && selectedVetId && date && time) && !saving

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!client || !pet || !selectedVetId || !date || !time) return
    setSaving(true)
    setFormError('')
    try {
      await scheduleAppointment(client.clienteId, {
        petId: pet.id,
        vetId: selectedVetId,
        reason,
        date,
        time,
      })
      navigate(`/personal/agenda?fecha=${date}&medico=${selectedVetId}`, {
        state: { notice: `Cita de ${pet.name} agendada para el ${longDate(date)} a las ${time}.` },
      })
    } catch (error) {
      setFormError(errorText(error, 'No pudimos agendar la cita. Inténtalo de nuevo.'))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <PageHeader
        breadcrumb={[{ label: 'Agenda', to: '/personal/agenda' }, { label: 'Nueva cita' }]}
        title="Nueva cita"
        subtitle="Busca al tutor, elige a su mascota y encuentra un hueco en la agenda."
        action={
          <ButtonLink to="/personal/agenda" variant="secondary" icon="arrowLeft">
            Volver a la agenda
          </ButtonLink>
        }
      />

      <div className={formStyles.layout}>
        <div className={formStyles.main}>
          <Card className={formStyles.section}>
            <h2 className={formStyles.heading}>
              <span className={formStyles.step}>1</span> Tutor
            </h2>
            {client ? (
              <div className={styles.chosen}>
                <span className={styles.chosenIcon}>
                  <Icon name="checkCircle" size={18} />
                </span>
                <div>
                  <strong>{clientName(client)}</strong>
                  <small>
                    {[client.telefono, client.email].filter(Boolean).join(' · ')}
                  </small>
                </div>
                <Button type="button" variant="secondary" onClick={() => chooseClient(null)}>
                  Cambiar
                </Button>
              </div>
            ) : (
              <>
                <label className={styles.search}>
                  <Icon name="mail" size={16} />
                  <input
                    type="search"
                    placeholder="Buscar por nombre, usuario o correo…"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      setSearchError('')
                    }}
                    aria-label="Buscar tutor"
                  />
                </label>
                {searchError && <p className={styles.error}>{searchError}</p>}
                {clients === null && !searchError && <p className={styles.muted}>Buscando…</p>}
                {clients?.length === 0 && (
                  <p className={styles.muted}>No hay tutores que coincidan con la búsqueda.</p>
                )}
                {clients && clients.length > 0 && (
                  <ul className={styles.results}>
                    {clients.slice(0, MAX_RESULTS).map((c) => (
                      <li key={c.clienteId}>
                        <button type="button" className={styles.result} onClick={() => chooseClient(c)}>
                          <strong>{clientName(c)}</strong>
                          <small>{[c.telefono, c.email].filter(Boolean).join(' · ')}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </Card>

          {client && (
            <Card className={formStyles.section}>
              <h2 className={formStyles.heading}>
                <span className={formStyles.step}>2</span> Mascota y motivo
              </h2>
              {petsError && <p className={styles.error}>{petsError}</p>}
              {pets === null && !petsError && <p className={styles.muted}>Cargando sus mascotas…</p>}
              {pets?.length === 0 && (
                <p className={styles.muted}>
                  Este tutor no tiene mascotas activas. Hay que registrarle una antes de agendar.
                </p>
              )}
              {pets && pets.length > 0 && (
                <div className={formStyles.pets} role="radiogroup" aria-label="Mascota">
                  {pets.map((p) => (
                    <label key={p.id} className={formStyles.petChoice}>
                      <input
                        type="radio"
                        name="pet"
                        value={p.id}
                        checked={p.id === petId}
                        onChange={() => setPetId(p.id)}
                      />
                      <PetAvatar name={p.name} size={44} />
                      <span className={formStyles.petText}>
                        <strong>{p.name}</strong>
                        <small>
                          {p.breed} · {p.age}
                        </small>
                      </span>
                      <span className={formStyles.radio}>
                        <Icon name="checkCircle" size={20} />
                      </span>
                    </label>
                  ))}
                </div>
              )}
              <div className={formStyles.row}>
                <Select label="Servicio *" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Veterinario/a *"
                  value={selectedVetId}
                  disabled={vets.length === 0}
                  onChange={(e) => {
                    setVetId(e.target.value)
                    setTime(null)
                  }}
                >
                  {vets.length === 0 && <option value="">Cargando…</option>}
                  {vets.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </Select>
              </div>
              <Textarea
                label="Notas para el motivo (opcional)"
                value={notes}
                maxLength={MAX_NOTES}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Card>
          )}

          {client && pets && pets.length > 0 && (
            <Card className={formStyles.section}>
              <h2 className={formStyles.heading}>
                <span className={formStyles.step}>3</span> Fecha y hora
              </h2>
              <DateStrip
                value={date}
                onChange={(iso) => {
                  setDate(iso)
                  setTime(null)
                }}
              />
              <TimeSlots
                vetId={selectedVetId}
                date={date}
                value={time}
                onChange={setTime}
                onDuration={onDuration}
              />
            </Card>
          )}
        </div>

        <aside>
          <Card className={styles.summary}>
            <h2 className={formStyles.heading}>Resumen</h2>
            <ul className={styles.rows}>
              <li>
                <Icon name="mail" size={16} />
                {client ? clientName(client) : 'Elige un tutor'}
              </li>
              <li>
                <Icon name="paw" size={16} />
                {pet ? pet.name : 'Elige una mascota'}
              </li>
              <li>
                <Icon name="clipboard" size={16} />
                {reason}
              </li>
              <li>
                <Icon name="stethoscope" size={16} />
                {vets.find((v) => v.id === selectedVetId)?.name ?? 'Elige un veterinario'}
              </li>
              <li>
                <Icon name="calendar" size={16} />
                {date ? longDate(date) : 'Elige un día'}
              </li>
              <li>
                <Icon name="clock" size={16} />
                {time ? `${time}–${addMinutes(time, minutes)}` : 'Elige una hora'}
              </li>
            </ul>
          </Card>
        </aside>
      </div>

      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <Card className={formStyles.bar}>
        <span className={formStyles.barNote}>
          La cita quedará Programada y el tutor recibirá el aviso si tiene la app abierta.
        </span>
        <div className={formStyles.barActions}>
          <ButtonLink to="/personal/agenda" variant="secondary">
            Cancelar
          </ButtonLink>
          <Button type="submit" icon="check" disabled={!ready}>
            {saving ? 'Agendando…' : 'Agendar cita'}
          </Button>
        </div>
      </Card>
    </form>
  )
}
