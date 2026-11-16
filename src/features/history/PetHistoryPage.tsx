import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { Tabs } from '../../components/ui/Tabs'
import { ApiError } from '../../lib/api'
import { longDate, todayIso } from '../../utils/date'
import { getPetHistory, type ClinicalHistory, type TreatmentStatus } from './historyApi'
import styles from './PetHistoryPage.module.css'

type Tab = 'atenciones' | 'tratamientos' | 'vacunas'

const TREATMENT_BADGE: Record<TreatmentStatus, { label: string; tone: 'success' | 'neutral' | 'danger' }> = {
  EN_CURSO: { label: 'En curso', tone: 'success' },
  FINALIZADO: { label: 'Finalizado', tone: 'neutral' },
  SUSPENDIDO: { label: 'Suspendido', tone: 'danger' },
}

/** Ruta del tutor: /mis-mascotas/:id. */
export function PetHistoryPage() {
  const { id = '' } = useParams()
  return <PetHistoryView key={id} petId={id} variant="tutor" />
}

interface PetHistoryViewProps {
  petId: string
  /** tutor: su propia mascota (solo lectura). staff: cualquier mascota, desde la zona del personal. */
  variant: 'tutor' | 'staff'
}

/**
 * Ficha de una mascota con su historia clínica. Los datos de la mascota vienen en la misma
 * respuesta, así que sirve tanto al tutor como al personal.
 */
export function PetHistoryView({ petId, variant }: PetHistoryViewProps) {
  const id = petId
  const staff = variant === 'staff'
  const [history, setHistory] = useState<ClinicalHistory | null>(null)
  const [error, setError] = useState('')
  // 403: la mascota no es del cliente. Reintentar no cambiaría nada.
  const [forbidden, setForbidden] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [tab, setTab] = useState<Tab>('atenciones')

  useEffect(() => {
    let active = true
    getPetHistory(id)
      .then((h) => active && setHistory(h))
      .catch((err: unknown) => {
        if (!active) return
        if (err instanceof ApiError && err.code === '6619') {
          setForbidden(true)
          setError(
            staff
              ? 'No tienes permiso para ver la historia de esta mascota.'
              : 'Esta ficha no pertenece a ninguna de tus mascotas.',
          )
        } else {
          setError(err instanceof ApiError ? err.message : 'No pudimos cargar su historia clínica.')
        }
      })
    return () => {
      active = false
    }
  }, [id, attempt, staff])

  const pet = history?.pet
  const name = pet?.name ?? (staff ? 'la mascota' : 'tu mascota')
  const today = todayIso()
  const ownerPath = history ? `/personal/tutores/${history.ownerId}` : '/personal/tutores'

  return (
    <>
      <PageHeader
        breadcrumb={
          staff
            ? [
                { label: 'Tutores', to: '/personal/tutores' },
                { label: 'Ficha del tutor', to: ownerPath },
                { label: pet?.name ?? 'Historia clínica' },
              ]
            : [{ label: 'Mis mascotas', to: '/mis-mascotas' }, { label: pet?.name ?? 'Ficha' }]
        }
        title={pet ? `${staff ? 'Historia clínica' : 'La ficha'} de ${pet.name}` : 'Historia clínica'}
        subtitle="Atenciones, tratamientos y vacunas, de lo más reciente a lo más antiguo."
        action={
          staff ? (
            history && pet?.active !== false ? (
              <ButtonLink to={`/personal/citas/nueva?tutor=${history.ownerId}`} icon="plus">
                Nueva cita
              </ButtonLink>
            ) : undefined
          ) : (
            <ButtonLink to="/mis-mascotas" variant="secondary" icon="arrowLeft">
              Volver a mis mascotas
            </ButtonLink>
          )
        }
      />

      {pet && (
        <Card className={styles.pet}>
          <PetAvatar name={pet.name} size={64} photoUrl={pet.photoUrl} />
          <div className={styles.petText}>
            <strong>{pet.name}</strong>
            <span>{[pet.breed, pet.age, pet.gender].filter(Boolean).join(' · ')}</span>
          </div>
          {pet.active === false && <Badge tone="neutral">Inactiva</Badge>}
        </Card>
      )}
      {staff && history && (
        <p className={styles.ownerLink}>
          <Link to={ownerPath}>← Ver la ficha del tutor</Link>
        </p>
      )}

      {error ? (
        <Card className={styles.status} role="alert">
          <p className={styles.error}>{error}</p>
          {!forbidden && (
            <Button
              variant="secondary"
              onClick={() => {
                setError('')
                setAttempt((n) => n + 1)
              }}
            >
              Reintentar
            </Button>
          )}
        </Card>
      ) : !history ? (
        <Card className={styles.status} role="status">
          <p className={styles.muted}>Cargando su historia clínica…</p>
        </Card>
      ) : (
        <>
          <div className={styles.toolbar}>
            <Tabs
              label="Secciones de la historia clínica"
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'atenciones', label: `Atenciones (${history.attentions.length})` },
                { id: 'tratamientos', label: `Tratamientos (${history.treatments.length})` },
                { id: 'vacunas', label: `Vacunas (${history.vaccines.length})` },
              ]}
            />
          </div>

          {tab === 'atenciones' &&
            (history.attentions.length === 0 ? (
              <Empty text={`Todavía no hay atenciones registradas para ${name}.`} />
            ) : (
              <ul className={styles.list}>
                {history.attentions.map((a) => (
                  <li key={a.id}>
                    <Card className={styles.item}>
                      <div className={styles.itemHead}>
                        <span className={styles.icon}>
                          <Icon name="stethoscope" size={18} />
                        </span>
                        <div>
                          <strong>{a.diagnosis}</strong>
                          <small>
                            {longDate(a.date)}
                            {a.vetName && ` · ${a.vetName}`}
                          </small>
                        </div>
                      </div>
                      <dl className={styles.details}>
                        {a.reason && <Detail label="Motivo de consulta" value={a.reason} />}
                        {a.procedures && <Detail label="Procedimientos" value={a.procedures} />}
                        {a.notes && <Detail label="Observaciones" value={a.notes} />}
                        {a.weightKg !== null && (
                          <Detail label="Peso" value={`${a.weightKg.toLocaleString('es')} kg`} />
                        )}
                        {a.temperatureC !== null && (
                          <Detail
                            label="Temperatura"
                            value={`${a.temperatureC.toLocaleString('es')} °C`}
                          />
                        )}
                      </dl>
                    </Card>
                  </li>
                ))}
              </ul>
            ))}

          {tab === 'tratamientos' &&
            (history.treatments.length === 0 ? (
              <Empty text={`${name} no tiene tratamientos registrados.`} />
            ) : (
              <ul className={styles.list}>
                {history.treatments.map((t) => (
                  <li key={t.id}>
                    <Card className={styles.item}>
                      <div className={styles.itemHead}>
                        <span className={styles.icon}>
                          <Icon name="clipboard" size={18} />
                        </span>
                        <div>
                          <strong>
                            {t.medicine} · {t.dose}
                          </strong>
                          <small>
                            Desde el {longDate(t.start)}
                            {t.end && ` hasta el ${longDate(t.end)}`}
                            {t.vetName && ` · ${t.vetName}`}
                          </small>
                        </div>
                        <Badge tone={TREATMENT_BADGE[t.status].tone}>
                          {TREATMENT_BADGE[t.status].label}
                        </Badge>
                      </div>
                      {(t.frequency || t.instructions) && (
                        <dl className={styles.details}>
                          {t.frequency && <Detail label="Frecuencia" value={t.frequency} />}
                          {t.instructions && <Detail label="Indicaciones" value={t.instructions} />}
                        </dl>
                      )}
                    </Card>
                  </li>
                ))}
              </ul>
            ))}

          {tab === 'vacunas' &&
            (history.vaccines.length === 0 ? (
              <Empty text={`${name} no tiene vacunas registradas.`} />
            ) : (
              <ul className={styles.list}>
                {history.vaccines.map((v) => {
                  const overdue = v.nextDose !== null && v.nextDose < today
                  return (
                    <li key={v.id}>
                      <Card className={styles.item}>
                        <div className={styles.itemHead}>
                          <span className={styles.icon}>
                            <Icon name="shield" size={18} />
                          </span>
                          <div>
                            <strong>{v.name}</strong>
                            <small>
                              Aplicada el {longDate(v.applied)}
                              {v.vetName && ` · ${v.vetName}`}
                            </small>
                          </div>
                          {v.nextDose && (
                            <Badge tone={overdue ? 'danger' : 'success'}>
                              {overdue ? 'Dosis vencida' : 'Al día'}
                            </Badge>
                          )}
                        </div>
                        <dl className={styles.details}>
                          {v.nextDose && (
                            <Detail label="Próxima dosis" value={longDate(v.nextDose)} />
                          )}
                          {v.batch && <Detail label="Lote" value={v.batch} />}
                          {v.notes && <Detail label="Observaciones" value={v.notes} />}
                        </dl>
                      </Card>
                    </li>
                  )
                })}
              </ul>
            ))}
        </>
      )}

      <p className={styles.legal}>
        <Icon name="lock" size={14} />
        {staff
          ? 'La historia clínica no se puede editar ni borrar: está bajo reserva legal (Ley 576 de 2000). Las atenciones se registran desde la agenda.'
          : 'La historia clínica la registra el equipo veterinario y no se puede modificar: está bajo reserva legal (Ley 576 de 2000). Solo tú y la clínica podéis consultarla.'}
      </p>
    </>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <Card className={styles.status}>
      <span className={styles.icon}>
        <Icon name="heartPulse" size={20} />
      </span>
      <p className={styles.muted}>{text}</p>
      <p className={styles.muted}>Aparecerá aquí después de sus visitas a la clínica.</p>
    </Card>
  )
}
