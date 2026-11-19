import { useEffect, useState, type FormEvent } from 'react'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Banner } from '../../components/ui/Banner'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { Select } from '../../components/ui/Select'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import type { Vet } from '../../types'
import { listVets } from '../appointments/appointmentsApi'
import {
  getDuration,
  getSchedule,
  MAX_DURATION,
  MIN_DURATION,
  saveDuration,
  saveSchedule,
  validateRanges,
  type Range,
  type WeekSchedule,
} from './schedulesApi'
import styles from './SchedulesPage.module.css'

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const dayName = (day: number) => DAYS[day - 1]
const CLINIC = ''

const errorText = (error: unknown, fallback: string) =>
  error instanceof ApiError ? error.message : fallback

type Loaded = { key: string; schedule: WeekSchedule } | { key: string; error: string }

/**
 * Horarios de atención (CIT-08): de ellos salen las horas libres al agendar. El administrador
 * edita la semana de la clínica o la de un veterinario y la duración de las citas; el
 * veterinario los consulta.
 */
export function SchedulesPage() {
  const { user, clientId } = useSession()
  const isAdmin = user.role === 'ADMIN'
  const [vets, setVets] = useState<Vet[]>([])
  // El veterinario ve primero su propio horario (se reconoce por su nombre en la lista).
  const [target, setTarget] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [draft, setDraft] = useState<Range[] | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    listVets(clientId)
      .then(setVets)
      .catch(() => setVets([]))
  }, [clientId])

  const ownVetId = vets.find((v) => v.name === `${user.name} ${user.lastName}`)?.id
  const selected = target ?? (isAdmin ? CLINIC : (ownVetId ?? CLINIC))
  const forVet = selected !== CLINIC
  const vetName = vets.find((v) => v.id === selected)?.name ?? ''

  useEffect(() => {
    let active = true
    const key = selected
    getSchedule(key || undefined)
      .then((schedule) => active && setLoaded({ key, schedule }))
      .catch((error: unknown) => active && setLoaded({ key, error: errorText(error, 'No pudimos cargar el horario.') }))
    return () => {
      active = false
    }
  }, [selected])

  const current = loaded?.key === selected ? loaded : null
  const schedule = current && 'schedule' in current ? current.schedule : null
  const ranges = draft ?? schedule?.ranges ?? []
  const dirty = draft !== null

  const choose = (value: string) => {
    setTarget(value)
    setDraft(null)
    setFormError('')
    setNotice('')
  }

  const edit = (next: Range[]) => {
    setDraft(next)
    setFormError('')
    setNotice('')
  }
  const update = (index: number, change: Partial<Range>) =>
    edit(ranges.map((r, i) => (i === index ? { ...r, ...change } : r)))
  const remove = (index: number) => edit(ranges.filter((_, i) => i !== index))
  const add = (day: number) => {
    const last = ranges.filter((r) => r.day === day).at(-1)
    const start = last ? last.end : '08:00'
    edit([...ranges, { day, start, end: start < '20:00' ? addHours(start, 4) : '23:59' }])
  }

  const reloadSelected = async (message: string) => {
    const schedule = await getSchedule(selected || undefined)
    setLoaded({ key: selected, schedule })
    setDraft(null)
    setNotice(message)
  }

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    const problem = validateRanges(ranges, dayName)
    if (problem) {
      setFormError(problem)
      return
    }
    setSaving(true)
    setFormError('')
    try {
      await saveSchedule(ranges, selected || undefined)
      await reloadSelected(forVet ? `Horario de ${vetName} guardado.` : 'Horario de la clínica guardado.')
    } catch (error) {
      setFormError(errorText(error, 'No pudimos guardar el horario.'))
    } finally {
      setSaving(false)
    }
  }

  const revertToClinic = async () => {
    setSaving(true)
    setFormError('')
    try {
      await saveSchedule([], selected)
      await reloadSelected(`${vetName} vuelve a usar el horario de la clínica.`)
    } catch (error) {
      setFormError(errorText(error, 'No pudimos cambiar el horario.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Horarios de atención"
        subtitle="De estos horarios salen las horas libres que ven los tutores y la recepción al agendar."
      />

      <div className={styles.layout}>
        <Card className={styles.main}>
          <form onSubmit={handleSave} className={styles.form}>
            <div className={styles.toolbar}>
              <Select label="Horario de" value={selected} onChange={(e) => choose(e.target.value)}>
                <option value={CLINIC}>La clínica (horario general)</option>
                {vets.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </Select>
            </div>

            {forVet && schedule?.usesClinic && !dirty && (
              <Banner icon="calendarClock">
                {vetName} usa el horario de la clínica.
                {isAdmin && ' Si lo cambias y guardas, tendrá su propio horario los días con franjas.'}
              </Banner>
            )}
            {notice && (
              <p className={styles.notice} role="status">
                <Icon name="checkCircle" size={16} />
                {notice}
              </p>
            )}

            {!current ? (
              <p className={styles.muted} role="status">
                Cargando horario…
              </p>
            ) : 'error' in current ? (
              <p className={styles.error} role="alert">
                {current.error}
              </p>
            ) : (
              <ul className={styles.days}>
                {DAYS.map((name, i) => {
                  const day = i + 1
                  const dayRanges = ranges.map((r, index) => ({ r, index })).filter(({ r }) => r.day === day)
                  return (
                    <li key={day} className={styles.day}>
                      <strong className={styles.dayName}>{name}</strong>
                      <div className={styles.ranges}>
                        {dayRanges.length === 0 && (
                          <span className={styles.closed}>
                            {forVet && !schedule?.usesClinic ? 'Horario de la clínica' : 'Cerrado'}
                          </span>
                        )}
                        {dayRanges.map(({ r, index }) =>
                          isAdmin ? (
                            <span key={index} className={styles.range}>
                              <input
                                type="time"
                                value={r.start}
                                aria-label={`${name}: inicio`}
                                onChange={(e) => update(index, { start: e.target.value })}
                              />
                              <span aria-hidden="true">–</span>
                              <input
                                type="time"
                                value={r.end}
                                aria-label={`${name}: fin`}
                                onChange={(e) => update(index, { end: e.target.value })}
                              />
                              <button
                                type="button"
                                className={styles.remove}
                                onClick={() => remove(index)}
                                aria-label={`Quitar la franja de ${name} de ${r.start} a ${r.end}`}
                              >
                                <Icon name="close" size={14} />
                              </button>
                            </span>
                          ) : (
                            <span key={index} className={styles.rangeText}>
                              {r.start}–{r.end}
                            </span>
                          ),
                        )}
                      </div>
                      {isAdmin && (
                        <button type="button" className={styles.add} onClick={() => add(day)}>
                          <Icon name="plus" size={14} />
                          Añadir franja
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}

            {formError && (
              <p className={styles.error} role="alert">
                {formError}
              </p>
            )}

            {isAdmin && schedule && (
              <div className={styles.actions}>
                {forVet && !schedule.usesClinic && (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={saving}
                    onClick={() => void revertToClinic()}
                  >
                    Volver al horario de la clínica
                  </Button>
                )}
                <Button type="button" variant="secondary" disabled={!dirty || saving} onClick={() => choose(selected)}>
                  Descartar cambios
                </Button>
                <Button type="submit" icon="check" disabled={!dirty || saving}>
                  {saving ? 'Guardando…' : 'Guardar horario'}
                </Button>
              </div>
            )}
          </form>
        </Card>

        <aside className={styles.side}>
          {isAdmin && <DurationCard />}
          <Card className={styles.info}>
            <h2>Cómo funciona</h2>
            <ul>
              <li>Un día sin franjas está cerrado. Puede haber varias franjas el mismo día, sin cruzarse.</li>
              <li>
                El horario de un veterinario reemplaza al de la clínica solo los días en que tiene franjas; el
                resto de días usa el de la clínica.
              </li>
              <li>Las horas ocupadas por otra cita y las que ya pasaron no se ofrecen al agendar.</li>
              {!isAdmin && <li>Solo la administración puede cambiar los horarios.</li>}
            </ul>
          </Card>
        </aside>
      </div>
    </>
  )
}

/** Duración de las citas (parámetro `duracion_cita_minutos`, solo ADMIN). */
function DurationCard() {
  const [value, setValue] = useState('')
  const [saved, setSaved] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    getDuration()
      .then((minutes) => {
        if (!active || minutes === null) return
        setSaved(minutes)
        setValue(String(minutes))
      })
      .catch((err: unknown) => active && setError(errorText(err, 'No pudimos cargar la duración.')))
    return () => {
      active = false
    }
  }, [])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const minutes = Number(value)
    if (!Number.isInteger(minutes) || minutes < MIN_DURATION || minutes > MAX_DURATION) {
      setError(`Escribe un número entero entre ${MIN_DURATION} y ${MAX_DURATION}.`)
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await saveDuration(minutes)
      setSaved(minutes)
      setNotice('Duración guardada. Se aplica a las nuevas reservas.')
    } catch (err) {
      setError(errorText(err, 'No pudimos guardar la duración.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className={styles.info}>
      <form onSubmit={handleSubmit} noValidate className={styles.duration}>
        <h2>Duración de las citas</h2>
        <p className={styles.muted}>
          Las horas libres se ofrecen cada tantos minutos, y cada cita ocupa ese tiempo en la agenda del
          veterinario.
        </p>
        <TextField
          label="Minutos por cita"
          type="number"
          inputMode="numeric"
          min={MIN_DURATION}
          max={MAX_DURATION}
          value={value}
          error={error}
          onChange={(e) => {
            setValue(e.target.value)
            setError('')
            setNotice('')
          }}
        />
        {notice && (
          <p className={styles.notice} role="status">
            <Icon name="checkCircle" size={16} />
            {notice}
          </p>
        )}
        <Button type="submit" variant="secondary" disabled={saving || value === String(saved)}>
          {saving ? 'Guardando…' : 'Guardar duración'}
        </Button>
      </form>
    </Card>
  )
}

/** Suma horas a una hora HH:mm sin pasar de 23:59. */
function addHours(time: string, hours: number): string {
  const [h, m] = time.split(':').map(Number)
  const total = Math.min(h * 60 + m + hours * 60, 23 * 60 + 59)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}
