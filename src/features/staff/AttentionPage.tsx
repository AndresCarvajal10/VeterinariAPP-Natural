import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Dialog } from '../../components/ui/Dialog'
import { Icon } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { Textarea } from '../../components/ui/Textarea'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import { longDate, todayIso } from '../../utils/date'
import { isPending } from '../appointments/status'
import { getPetHistory, type ClinicalHistory } from '../history/historyApi'
import { getAgenda, type AgendaItem } from './agendaApi'
import {
  createAttention,
  createTreatment,
  createVaccine,
  LIMITS,
  type TreatmentInput,
  type VaccineInput,
} from './clinicalApi'
import styles from './AttentionPage.module.css'

/** Fila de tratamiento o vacuna del formulario, con su estado de guardado. */
type Row<T> = T & { key: number; saved: boolean; error: string }

type Errors = Record<string, string>

let nextKey = 1
const emptyTreatment = (): Row<TreatmentInput> => ({
  key: nextKey++,
  medicine: '',
  dose: '',
  frequency: '',
  instructions: '',
  start: todayIso(),
  end: '',
  saved: false,
  error: '',
})
const emptyVaccine = (): Row<VaccineInput> => ({
  key: nextKey++,
  name: '',
  batch: '',
  applied: todayIso(),
  nextDose: '',
  notes: '',
  saved: false,
  error: '',
})

const errorText = (error: unknown, fallback: string) =>
  error instanceof ApiError ? error.message : fallback

/** Ruta: /personal/atencion/:id?fecha=YYYY-MM-DD (la fecha permite recuperar la cita de la agenda). */
export function AttentionPage() {
  const { id = '' } = useParams()
  const [searchParams] = useSearchParams()
  const date = searchParams.get('fecha') ?? todayIso()
  const [item, setItem] = useState<AgendaItem | null | undefined>(undefined)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true
    getAgenda(date)
      .then((list) => active && setItem(list.find((a) => a.id === id) ?? null))
      .catch((error: unknown) => active && setLoadError(errorText(error, 'No pudimos cargar la cita.')))
    return () => {
      active = false
    }
  }, [date, id])

  const header = (
    <PageHeader
      breadcrumb={[{ label: 'Agenda', to: `/personal/agenda?fecha=${date}` }, { label: 'Registrar atención' }]}
      title="Registrar atención"
      subtitle="Diagnóstico, tratamientos y vacunas de la visita."
    />
  )

  if (loadError) {
    return (
      <>
        {header}
        <Card className={styles.status} role="alert">
          {loadError}
        </Card>
      </>
    )
  }
  if (item === undefined) {
    return (
      <>
        {header}
        <Card className={styles.status} role="status">
          Cargando la cita…
        </Card>
      </>
    )
  }
  // Solo citas propias, pendientes y de hoy o anteriores (el backend lo vuelve a comprobar).
  if (!item || !isPending(item) || item.date > todayIso()) {
    return <Navigate to={`/personal/agenda?fecha=${date}`} replace />
  }
  return <AttentionForm item={item} />
}

function AttentionForm({ item }: { item: AgendaItem }) {
  const navigate = useNavigate()
  const [reason, setReason] = useState(item.reason)
  const [diagnosis, setDiagnosis] = useState('')
  const [procedures, setProcedures] = useState('')
  const [notes, setNotes] = useState('')
  const [weight, setWeight] = useState('')
  const [temperature, setTemperature] = useState('')
  const [treatments, setTreatments] = useState<Row<TreatmentInput>[]>([])
  const [vaccines, setVaccines] = useState<Row<VaccineInput>[]>([])
  const [errors, setErrors] = useState<Errors>({})
  const [attentionId, setAttentionId] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const today = todayIso()
  const locked = attentionId !== null

  const updateTreatment = (key: number, changes: Partial<TreatmentInput>) =>
    setTreatments((list) => list.map((t) => (t.key === key ? { ...t, ...changes } : t)))
  const updateVaccine = (key: number, changes: Partial<VaccineInput>) =>
    setVaccines((list) => list.map((v) => (v.key === key ? { ...v, ...changes } : v)))

  const validate = (): Errors => {
    const next: Errors = {}
    if (!diagnosis.trim()) next.diagnosis = 'El diagnóstico es obligatorio.'
    const w = weight.trim() ? Number(weight.replace(',', '.')) : null
    if (w !== null && (!Number.isFinite(w) || w <= 0 || w > 9999.99)) next.weight = 'Peso no válido.'
    const t = temperature.trim() ? Number(temperature.replace(',', '.')) : null
    if (t !== null && (!Number.isFinite(t) || t < 30 || t > 45))
      next.temperature = 'Entre 30 y 45 °C.'
    for (const tr of treatments) {
      if (tr.saved) continue
      if (!tr.medicine.trim()) next[`t${tr.key}medicine`] = 'Obligatorio.'
      if (!tr.dose.trim()) next[`t${tr.key}dose`] = 'Obligatoria.'
      if (!tr.start) next[`t${tr.key}start`] = 'Obligatoria.'
      if (tr.end && tr.start && tr.end < tr.start) next[`t${tr.key}end`] = 'No puede ser anterior al inicio.'
    }
    for (const v of vaccines) {
      if (v.saved) continue
      if (!v.name.trim()) next[`v${v.key}name`] = 'Obligatorio.'
      if (!v.applied) next[`v${v.key}applied`] = 'Obligatoria.'
      else if (v.applied > today) next[`v${v.key}applied`] = 'No puede ser futura.'
      if (v.nextDose && v.applied && v.nextDose <= v.applied)
        next[`v${v.key}nextDose`] = 'Debe ser posterior a la aplicación.'
    }
    return next
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const next = validate()
    setErrors(next)
    setFormError('')
    if (Object.keys(next).length === 0) setConfirming(true)
  }

  /** Guarda la atención (una sola vez) y después cada tratamiento y vacuna pendiente. */
  const save = async () => {
    setConfirming(false)
    setSaving(true)
    setFormError('')
    let id = attentionId
    try {
      if (!id) {
        id = await createAttention({
          appointmentId: item.id,
          reason,
          diagnosis,
          procedures,
          notes,
          weightKg: weight.trim() ? Number(weight.replace(',', '.')) : null,
          temperatureC: temperature.trim() ? Number(temperature.replace(',', '.')) : null,
        })
        setAttentionId(id)
      }
    } catch (error) {
      setFormError(errorText(error, 'No pudimos registrar la atención.'))
      setSaving(false)
      return
    }

    let failed = false
    for (const tr of treatments.filter((t) => !t.saved)) {
      try {
        await createTreatment(item.petId, id, tr)
        setTreatments((list) => list.map((t) => (t.key === tr.key ? { ...t, saved: true, error: '' } : t)))
      } catch (error) {
        failed = true
        const message = errorText(error, 'No se pudo guardar.')
        setTreatments((list) => list.map((t) => (t.key === tr.key ? { ...t, error: message } : t)))
      }
    }
    for (const va of vaccines.filter((v) => !v.saved)) {
      try {
        await createVaccine(item.petId, id, va)
        setVaccines((list) => list.map((v) => (v.key === va.key ? { ...v, saved: true, error: '' } : v)))
      } catch (error) {
        failed = true
        const message = errorText(error, 'No se pudo guardar.')
        setVaccines((list) => list.map((v) => (v.key === va.key ? { ...v, error: message } : v)))
      }
    }
    setSaving(false)

    if (failed) {
      setFormError(
        'La atención quedó registrada, pero algunos tratamientos o vacunas no se guardaron. Revísalos y vuelve a intentarlo, o quítalos.',
      )
      return
    }
    navigate(`/personal/agenda?fecha=${item.date}`, {
      replace: true,
      state: { notice: `Atención de ${item.petName} registrada.` },
    })
  }

  const pendingCount = treatments.filter((t) => !t.saved).length + vaccines.filter((v) => !v.saved).length

  return (
    <form onSubmit={handleSubmit} noValidate>
      <PageHeader
        breadcrumb={[
          { label: 'Agenda', to: `/personal/agenda?fecha=${item.date}` },
          { label: 'Registrar atención' },
        ]}
        title={`Atención de ${item.petName}`}
        subtitle={`${longDate(item.date)} · ${item.start}–${item.end} · ${item.reason}`}
        action={
          <ButtonLink to={`/personal/agenda?fecha=${item.date}`} variant="secondary" icon="arrowLeft">
            Volver a la agenda
          </ButtonLink>
        }
      />

      <div className={styles.layout}>
        <div className={styles.main}>
          <Card className={styles.section}>
            <h2 className={styles.heading}>
              <Icon name="stethoscope" size={18} /> Atención
              {locked && <Badge tone="success">Registrada</Badge>}
            </h2>
            <Textarea
              label="Motivo de consulta"
              value={reason}
              maxLength={LIMITS.reason}
              disabled={locked}
              onChange={(e) => setReason(e.target.value)}
            />
            <div>
              <Textarea
                label="Diagnóstico *"
                value={diagnosis}
                maxLength={LIMITS.long}
                disabled={locked}
                onChange={(e) => setDiagnosis(e.target.value)}
              />
              {errors.diagnosis && <p className={styles.fieldError}>{errors.diagnosis}</p>}
            </div>
            <Textarea
              label="Procedimientos"
              value={procedures}
              maxLength={LIMITS.long}
              disabled={locked}
              onChange={(e) => setProcedures(e.target.value)}
            />
            <Textarea
              label="Observaciones"
              value={notes}
              maxLength={LIMITS.long}
              disabled={locked}
              onChange={(e) => setNotes(e.target.value)}
            />
            <div className={styles.row}>
              <TextField
                label="Peso (kg)"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={weight}
                disabled={locked}
                onChange={(e) => setWeight(e.target.value)}
                error={errors.weight}
              />
              <TextField
                label="Temperatura (°C)"
                type="number"
                inputMode="decimal"
                min={30}
                max={45}
                step="0.1"
                value={temperature}
                disabled={locked}
                onChange={(e) => setTemperature(e.target.value)}
                error={errors.temperature}
              />
            </div>
          </Card>

          <Card className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.heading}>
                <Icon name="clipboard" size={18} /> Tratamientos
              </h2>
              <Button
                type="button"
                variant="secondary"
                icon="plus"
                onClick={() => setTreatments((list) => [...list, emptyTreatment()])}
              >
                Añadir tratamiento
              </Button>
            </div>
            {treatments.length === 0 && <p className={styles.muted}>Sin tratamientos.</p>}
            {treatments.map((t) => (
              <fieldset key={t.key} className={styles.entry} disabled={t.saved}>
                <div className={styles.entryHead}>
                  {t.saved ? (
                    <Badge tone="success">Guardado</Badge>
                  ) : (
                    <button
                      type="button"
                      className={styles.remove}
                      onClick={() => setTreatments((list) => list.filter((x) => x.key !== t.key))}
                    >
                      Quitar
                    </button>
                  )}
                </div>
                <div className={styles.row}>
                  <TextField
                    label="Medicamento *"
                    value={t.medicine}
                    maxLength={LIMITS.short}
                    onChange={(e) => updateTreatment(t.key, { medicine: e.target.value })}
                    error={errors[`t${t.key}medicine`]}
                  />
                  <TextField
                    label="Dosis *"
                    value={t.dose}
                    maxLength={LIMITS.short}
                    onChange={(e) => updateTreatment(t.key, { dose: e.target.value })}
                    error={errors[`t${t.key}dose`]}
                  />
                </div>
                <div className={styles.row}>
                  <TextField
                    label="Frecuencia"
                    value={t.frequency}
                    maxLength={LIMITS.short}
                    placeholder="Cada 12 horas"
                    onChange={(e) => updateTreatment(t.key, { frequency: e.target.value })}
                  />
                  <TextField
                    label="Indicaciones"
                    value={t.instructions}
                    maxLength={LIMITS.long}
                    onChange={(e) => updateTreatment(t.key, { instructions: e.target.value })}
                  />
                </div>
                <div className={styles.row}>
                  <TextField
                    label="Inicio *"
                    type="date"
                    value={t.start}
                    onChange={(e) => updateTreatment(t.key, { start: e.target.value })}
                    error={errors[`t${t.key}start`]}
                  />
                  <TextField
                    label="Fin"
                    type="date"
                    value={t.end}
                    min={t.start}
                    onChange={(e) => updateTreatment(t.key, { end: e.target.value })}
                    error={errors[`t${t.key}end`]}
                  />
                </div>
                {t.error && <p className={styles.fieldError}>{t.error}</p>}
              </fieldset>
            ))}
          </Card>

          <Card className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.heading}>
                <Icon name="shield" size={18} /> Vacunas
              </h2>
              <Button
                type="button"
                variant="secondary"
                icon="plus"
                onClick={() => setVaccines((list) => [...list, emptyVaccine()])}
              >
                Añadir vacuna
              </Button>
            </div>
            {vaccines.length === 0 && <p className={styles.muted}>Sin vacunas.</p>}
            {vaccines.map((v) => (
              <fieldset key={v.key} className={styles.entry} disabled={v.saved}>
                <div className={styles.entryHead}>
                  {v.saved ? (
                    <Badge tone="success">Guardada</Badge>
                  ) : (
                    <button
                      type="button"
                      className={styles.remove}
                      onClick={() => setVaccines((list) => list.filter((x) => x.key !== v.key))}
                    >
                      Quitar
                    </button>
                  )}
                </div>
                <div className={styles.row}>
                  <TextField
                    label="Vacuna *"
                    value={v.name}
                    maxLength={LIMITS.short}
                    placeholder="Rabia"
                    onChange={(e) => updateVaccine(v.key, { name: e.target.value })}
                    error={errors[`v${v.key}name`]}
                  />
                  <TextField
                    label="Lote"
                    value={v.batch}
                    maxLength={LIMITS.batch}
                    onChange={(e) => updateVaccine(v.key, { batch: e.target.value })}
                  />
                </div>
                <div className={styles.row}>
                  <TextField
                    label="Fecha de aplicación *"
                    type="date"
                    value={v.applied}
                    max={today}
                    onChange={(e) => updateVaccine(v.key, { applied: e.target.value })}
                    error={errors[`v${v.key}applied`]}
                  />
                  <TextField
                    label="Próxima dosis"
                    type="date"
                    value={v.nextDose}
                    min={v.applied}
                    onChange={(e) => updateVaccine(v.key, { nextDose: e.target.value })}
                    error={errors[`v${v.key}nextDose`]}
                  />
                </div>
                <TextField
                  label="Observaciones"
                  value={v.notes}
                  maxLength={LIMITS.long}
                  onChange={(e) => updateVaccine(v.key, { notes: e.target.value })}
                />
                {v.error && <p className={styles.fieldError}>{v.error}</p>}
              </fieldset>
            ))}
          </Card>
        </div>

        <PetSidebar item={item} />
      </div>

      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <Card className={styles.bar}>
        <span className={styles.muted}>
          <Icon name="lock" size={14} /> Lo registrado no se puede editar ni borrar (Ley 576 de 2000).
        </span>
        <Button type="submit" icon="check" disabled={saving || (locked && pendingCount === 0)}>
          {saving
            ? 'Guardando…'
            : locked
              ? 'Guardar los pendientes'
              : 'Registrar atención'}
        </Button>
      </Card>

      {confirming && (
        <Dialog
          title={locked ? 'Guardar los pendientes' : `¿Registrar la atención de ${item.petName}?`}
          description={
            locked
              ? `Se guardarán ${pendingCount} ${pendingCount === 1 ? 'registro' : 'registros'} en su historia clínica.`
              : `Se guardará en su historia clínica con ${treatments.length} tratamiento(s) y ${vaccines.length} vacuna(s), y la cita pasará a Atendida. Después no se podrá editar ni borrar.`
          }
          icon="stethoscope"
          onClose={() => setConfirming(false)}
        >
          <div className={styles.dialogActions}>
            <Button type="button" variant="secondary" onClick={() => setConfirming(false)}>
              Revisar
            </Button>
            <Button type="button" icon="check" onClick={() => void save()}>
              Sí, registrar
            </Button>
          </div>
        </Dialog>
      )}
    </form>
  )
}

/** Datos de la cita e historia clínica previa de la mascota, como referencia para el veterinario. */
function PetSidebar({ item }: { item: AgendaItem }) {
  const [history, setHistory] = useState<ClinicalHistory | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getPetHistory(item.petId)
      .then((h) => active && setHistory(h))
      .catch((err: unknown) => active && setError(errorText(err, 'No se pudo cargar su historia.')))
    return () => {
      active = false
    }
  }, [item.petId])

  const activeTreatments = history?.treatments.filter((t) => t.status === 'EN_CURSO') ?? []

  return (
    <aside className={styles.side}>
      <Card className={styles.sideCard}>
        <div className={styles.pet}>
          <PetAvatar name={item.petName} size={48} />
          <div>
            <strong>{item.petName}</strong>
            <small>
              {item.clientName}
              {item.clientPhone && ` · ${item.clientPhone}`}
            </small>
          </div>
        </div>
      </Card>

      <Card className={styles.sideCard}>
        <h3>Historia previa</h3>
        {error && <p className={styles.fieldError}>{error}</p>}
        {!history && !error && <p className={styles.muted}>Cargando…</p>}
        {history && (
          <>
            <p className={styles.sideLabel}>Últimas atenciones</p>
            {history.attentions.length === 0 ? (
              <p className={styles.muted}>Ninguna.</p>
            ) : (
              <ul className={styles.sideList}>
                {history.attentions.slice(0, 3).map((a) => (
                  <li key={a.id}>
                    <strong>{a.diagnosis}</strong>
                    <small>
                      {longDate(a.date)}
                      {a.vetName && ` · ${a.vetName}`}
                    </small>
                  </li>
                ))}
              </ul>
            )}
            <p className={styles.sideLabel}>Tratamientos en curso</p>
            {activeTreatments.length === 0 ? (
              <p className={styles.muted}>Ninguno.</p>
            ) : (
              <ul className={styles.sideList}>
                {activeTreatments.map((t) => (
                  <li key={t.id}>
                    <strong>
                      {t.medicine} · {t.dose}
                    </strong>
                    <small>Desde el {longDate(t.start)}</small>
                  </li>
                ))}
              </ul>
            )}
            <p className={styles.sideLabel}>Vacunas</p>
            {history.vaccines.length === 0 ? (
              <p className={styles.muted}>Ninguna.</p>
            ) : (
              <ul className={styles.sideList}>
                {history.vaccines.slice(0, 5).map((v) => (
                  <li key={v.id}>
                    <strong>{v.name}</strong>
                    <small>
                      {longDate(v.applied)}
                      {v.nextDose && ` · próxima: ${longDate(v.nextDose)}`}
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Card>
      <Link to={`/personal/mascotas/${item.petId}`} className={styles.back}>
        Ver la historia clínica completa →
      </Link>
    </aside>
  )
}
