import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useAppointmentsChanged } from '../../app/InboxContext'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { Select } from '../../components/ui/Select'
import { ApiError } from '../../lib/api'
import type { AppointmentStatus, Vet } from '../../types'
import {
  addDays,
  dayNumber,
  fullDate,
  mondayOf,
  todayIso,
  weekdayAbbr,
} from '../../utils/date'
import { isPending, STATUS_BADGE } from '../appointments/status'
import {
  allowedTransitions,
  changeAppointmentStatus,
  getAgenda,
  getStaffSelectors,
  type AgendaItem,
  type StatusOption,
} from './agendaApi'
import styles from './AgendaPage.module.css'

type StatusFilter = 'todos' | AppointmentStatus

/** Texto del botón para cada cambio de estado que se puede hacer desde la agenda. */
const ACTION_LABEL: Partial<Record<AppointmentStatus, string>> = {
  confirmada: 'Confirmar',
  atendida: 'Atendida',
  'no-asistio': 'No asistió',
}

type WeekState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; byDate: Record<string, AgendaItem[]> }

export function AgendaPage() {
  const { user, clientId } = useSession()
  const isAdmin = user.role === 'ADMIN'
  const [searchParams] = useSearchParams()
  const location = useLocation()
  // Aviso al volver de registrar una atención.
  const notice = (location.state as { notice?: string } | null)?.notice ?? ''

  const [date, setDate] = useState(() => searchParams.get('fecha') ?? todayIso())
  const [vets, setVets] = useState<Vet[]>([])
  const [statuses, setStatuses] = useState<StatusOption[]>([])
  const [selectorsError, setSelectorsError] = useState('')
  // Al volver de crear una cita, la agenda abre en el veterinario de esa cita (?medico=).
  const [vetId, setVetId] = useState(() => searchParams.get('medico') ?? '')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos')
  const [search, setSearch] = useState('')
  const [week, setWeek] = useState<WeekState>({ status: 'loading' })
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')

  const weekStart = mondayOf(date)
  // El administrador ve la agenda de un veterinario concreto; por defecto, el primero.
  const selectedVetId = isAdmin ? vetId || vets[0]?.id || '' : ''
  const waitingForVet = isAdmin && !selectedVetId

  useEffect(() => {
    getStaffSelectors(clientId)
      .then(({ statuses, vets }) => {
        setStatuses(statuses)
        setVets(vets)
      })
      .catch((error: unknown) =>
        setSelectorsError(
          error instanceof ApiError ? error.message : 'No pudimos cargar las listas de selección.',
        ),
      )
  }, [clientId])

  /** Citas de los 7 días de la semana, para la tira de días con su número de citas. */
  const loadWeek = useCallback(async () => {
    const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
    const lists = await Promise.all(days.map((d) => getAgenda(d, selectedVetId || undefined)))
    return Object.fromEntries(days.map((d, i) => [d, lists[i]]))
  }, [weekStart, selectedVetId])

  useEffect(() => {
    if (waitingForVet) return
    let active = true
    loadWeek()
      .then((byDate) => active && setWeek({ status: 'ready', byDate }))
      .catch(
        (error: unknown) =>
          active &&
          setWeek({
            status: 'error',
            message: error instanceof ApiError ? error.message : 'No pudimos cargar la agenda.',
          }),
      )
    return () => {
      active = false
    }
  }, [loadWeek, waitingForVet])

  const reload = async () => {
    try {
      setWeek({ status: 'ready', byDate: await loadWeek() })
    } catch (error) {
      setWeek({
        status: 'error',
        message: error instanceof ApiError ? error.message : 'No pudimos cargar la agenda.',
      })
    }
  }

  // Citas creadas, canceladas o reprogramadas por otras personas llegan por SSE.
  const refreshQuietly = useCallback(() => {
    if (waitingForVet) return
    loadWeek()
      .then((byDate) => setWeek({ status: 'ready', byDate }))
      .catch(() => undefined)
  }, [loadWeek, waitingForVet])
  useAppointmentsChanged(refreshQuietly)

  const changeStatus = async (item: AgendaItem, target: AppointmentStatus) => {
    const option = statuses.find((s) => s.status === target)
    if (!option) {
      setActionError('No encontramos ese estado en la lista de estados de la clínica.')
      return
    }
    setBusyId(item.id)
    setActionError('')
    try {
      await changeAppointmentStatus(item.id, option.id)
      await reload()
    } catch (error) {
      setActionError(
        error instanceof ApiError ? error.message : 'No pudimos cambiar el estado de la cita.',
      )
    } finally {
      setBusyId(null)
    }
  }

  const dayItems = week.status === 'ready' ? (week.byDate[date] ?? []) : []
  const query = search.trim().toLowerCase()
  const visible = dayItems.filter(
    (a) =>
      (statusFilter === 'todos' || a.status === statusFilter) &&
      (!query ||
        a.petName.toLowerCase().includes(query) ||
        a.clientName.toLowerCase().includes(query)),
  )

  return (
    <>
      <PageHeader
        title="Agenda de citas"
        subtitle="Cada paciente, su momento. Organiza las visitas de la clínica."
        action={
          <ButtonLink to="/personal/citas/nueva" icon="plus">
            Nueva cita
          </ButtonLink>
        }
      />

      <div className={styles.dateBar}>
        <Button variant="secondary" onClick={() => setDate(todayIso())}>
          Hoy
        </Button>
        <button
          type="button"
          className={styles.arrow}
          aria-label="Día anterior"
          onClick={() => setDate(addDays(date, -1))}
        >
          <Icon name="chevronLeft" size={18} />
        </button>
        <strong className={styles.dateLabel}>{fullDate(date)}</strong>
        <button
          type="button"
          className={styles.arrow}
          aria-label="Día siguiente"
          onClick={() => setDate(addDays(date, 1))}
        >
          <Icon name="chevronRight" size={18} />
        </button>
      </div>

      <div className={styles.week} role="group" aria-label="Días de la semana">
        {Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((d) => {
          const count = week.status === 'ready' ? (week.byDate[d]?.length ?? 0) : null
          return (
            <button
              key={d}
              type="button"
              className={styles.day}
              aria-pressed={d === date}
              onClick={() => setDate(d)}
            >
              <strong>{dayNumber(d)}</strong>
              <span>
                {weekdayAbbr(d)}
                {d === todayIso() && ' · Hoy'}
                <small>
                  {count === null ? '…' : `${count} ${count === 1 ? 'cita' : 'citas'}`}
                </small>
              </span>
            </button>
          )
        })}
      </div>

      <Card className={styles.panel}>
        <div className={styles.filters}>
          <label className={styles.search}>
            <Icon name="paw" size={16} />
            <input
              type="search"
              placeholder="Buscar mascota o tutor/a…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Buscar mascota o tutor/a"
            />
          </label>
          {isAdmin && (
            <Select
              aria-label="Profesional"
              value={selectedVetId}
              onChange={(e) => setVetId(e.target.value)}
              disabled={vets.length === 0}
            >
              {vets.length === 0 && <option value="">Cargando profesionales…</option>}
              {vets.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </Select>
          )}
          <Select
            aria-label="Estado"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          >
            <option value="todos">Todos los estados</option>
            {(Object.keys(STATUS_BADGE) as AppointmentStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_BADGE[s].label}
              </option>
            ))}
          </Select>
        </div>

        {notice && !actionError && (
          <p className={styles.notice} role="status">
            <Icon name="checkCircle" size={16} /> {notice}
          </p>
        )}

        {(actionError || selectorsError) && (
          <p className={styles.error} role="alert">
            {actionError || selectorsError}
          </p>
        )}

        {week.status === 'loading' || waitingForVet ? (
          <p className={styles.empty} role="status">
            Cargando la agenda…
          </p>
        ) : week.status === 'error' ? (
          <div className={styles.empty} role="alert">
            <p>{week.message}</p>
            <Button variant="secondary" onClick={() => void reload()}>
              Reintentar
            </Button>
          </div>
        ) : visible.length === 0 ? (
          <p className={styles.empty}>
            {dayItems.length === 0 ? 'No hay citas este día.' : 'Ninguna cita coincide con los filtros.'}
          </p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Hora</th>
                  <th>Mascota</th>
                  <th>Tutor/a</th>
                  <th>Motivo</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((a) => {
                  const badge = STATUS_BADGE[a.status]
                  // El veterinario marca "Atendida" registrando la atención (la cita pasa a
                  // Atendida sola); el administrador no puede registrarla y la marca a mano.
                  const canRegister = !isAdmin && isPending(a) && a.date <= todayIso()
                  const actions = allowedTransitions(a.status).filter(
                    (t) => isAdmin || t !== 'atendida',
                  )
                  return (
                    <tr key={a.id}>
                      <td>
                        <strong>{a.start}</strong>
                        <small>30 min</small>
                      </td>
                      <td>
                        <span className={styles.pet}>
                          <PetAvatar name={a.petName} size={32} />
                          <Link to={`/personal/mascotas/${a.petId}`}>
                            <strong>{a.petName}</strong>
                          </Link>
                        </span>
                      </td>
                      <td>
                        {a.clientName}
                        {a.clientPhone && (
                          <small>
                            <a href={`tel:${a.clientPhone.replace(/\s/g, '')}`}>{a.clientPhone}</a>
                          </small>
                        )}
                      </td>
                      <td>
                        {a.reason}
                        {a.cancelReason && <small>Motivo de la cancelación: {a.cancelReason}</small>}
                      </td>
                      <td>
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                      </td>
                      <td>
                        {actions.length === 0 && !canRegister ? (
                          <span className={styles.muted}>—</span>
                        ) : (
                          <div className={styles.actions}>
                            {canRegister && (
                              <ButtonLink
                                to={`/personal/atencion/${a.id}?fecha=${a.date}`}
                                icon="stethoscope"
                              >
                                Registrar atención
                              </ButtonLink>
                            )}
                            {actions.map((target) => (
                              <Button
                                key={target}
                                variant={target === 'no-asistio' ? 'dangerText' : 'secondary'}
                                disabled={busyId === a.id}
                                onClick={() => void changeStatus(a, target)}
                              >
                                {ACTION_LABEL[target]}
                              </Button>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {week.status === 'ready' && (
          <p className={styles.footer}>
            {visible.length} de {dayItems.length} {dayItems.length === 1 ? 'cita' : 'citas'} ·
            Horas en tu hora local
          </p>
        )}
      </Card>
    </>
  )
}
