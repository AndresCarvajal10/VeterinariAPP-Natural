import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon, type IconName } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { ApiError } from '../../lib/api'
import { fullDate, nowTime, todayIso, weekdayLong } from '../../utils/date'
import { listVets } from '../appointments/appointmentsApi'
import { byDateAsc, isPending, STATUS_BADGE } from '../appointments/status'
import { getAgenda, type AgendaItem } from './agendaApi'
import styles from './PanelPage.module.css'

/** Cita de hoy con el nombre de su veterinario (el administrador ve varias agendas). */
type TodayItem = AgendaItem & { vetName: string }

const greeting = () => {
  const hour = new Date().getHours()
  return hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches'
}

const MAX_UPCOMING = 6

/** Panel principal del personal: el día de hoy de un vistazo (según el diseño de Figma). */
export function PanelPage() {
  const { user, clientId } = useSession()
  const isAdmin = user.role === 'ADMIN'
  const today = todayIso()
  const [items, setItems] = useState<TodayItem[] | null>(null)
  const [team, setTeam] = useState<{ id: string; name: string; count: number }[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const load = async (): Promise<TodayItem[]> => {
      if (!isAdmin) {
        const own = await getAgenda(today)
        return own.map((a) => ({ ...a, vetName: `${user.name} ${user.lastName}` }))
      }
      // El administrador ve la agenda de hoy de todos los veterinarios activos.
      const vets = await listVets(clientId)
      const lists = await Promise.all(vets.map((v) => getAgenda(today, v.id)))
      if (active) setTeam(vets.map((v, i) => ({ id: v.id, name: v.name, count: lists[i].length })))
      return lists.flatMap((list, i) => list.map((a) => ({ ...a, vetName: vets[i].name })))
    }
    load()
      .then((list) => active && setItems(list.sort(byDateAsc)))
      .catch(
        (err: unknown) =>
          active && setError(err instanceof ApiError ? err.message : 'No pudimos cargar el día de hoy.'),
      )
    return () => {
      active = false
    }
  }, [isAdmin, clientId, today, user.name, user.lastName])

  const all = items ?? []
  const pending = all.filter(isPending)
  const waiting = all.filter((a) => a.status === 'programada' || a.status === 'reprogramada')
  const confirmed = all.filter((a) => a.status === 'confirmada')
  const attended = all.filter((a) => a.status === 'atendida')
  const now = nowTime()
  // "Ahora en recepción": la siguiente cita pendiente (o la que debería estar atendiéndose).
  const current = pending.find((a) => a.end > now) ?? pending[0]

  const tiles: { label: string; value: number; hint: string; icon: IconName }[] = [
    {
      label: 'Citas de hoy',
      value: all.length,
      hint:
        all.length === 0
          ? 'Agenda libre'
          : `${pending.length} ${pending.length === 1 ? 'pendiente' : 'pendientes'}`,
      icon: 'calendarDays',
    },
    {
      label: 'Por confirmar',
      value: waiting.length,
      hint: waiting[0] ? `Próxima a las ${waiting[0].start}` : 'Ninguna en espera',
      icon: 'clock',
    },
    { label: 'Confirmadas', value: confirmed.length, hint: 'Listas para atender', icon: 'checkCircle' },
    {
      label: 'Atendidas',
      value: attended.length,
      hint: attended.length ? 'Un buen comienzo de día' : 'Aún ninguna',
      icon: 'heartPulse',
    },
  ]

  const actions: { title: string; hint: string; to: string; icon: IconName }[] = [
    { title: 'Crear una cita', hint: 'Encuentra el mejor hueco', to: '/personal/citas/nueva', icon: 'calendarPlus' },
    { title: 'Añadir tutor/a', hint: 'Con su contraseña temporal', to: '/personal/tutores?nuevo=1', icon: 'user' },
    { title: 'Ver la agenda', hint: 'Día y semana completos', to: '/personal/agenda', icon: 'calendarDays' },
    { title: 'Ver reportes', hint: 'Citas y atenciones', to: '/personal/reportes', icon: 'clipboard' },
  ]

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.name}`}
        subtitle={`Hoy es ${weekdayLong(today).toLowerCase()}: así va ${isAdmin ? 'tu clínica' : 'tu agenda'}. ${fullDate(today)}.`}
        action={
          <ButtonLink to="/personal/citas/nueva" icon="plus">
            Nueva cita
          </ButtonLink>
        }
      />

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.tiles}>
        {tiles.map((t) => (
          <Card key={t.label} className={styles.tile}>
            <div className={styles.tileHead}>
              <span>{t.label}</span>
              <span className={styles.tileIcon}>
                <Icon name={t.icon} size={16} />
              </span>
            </div>
            <strong>{items === null ? '…' : t.value}</strong>
            <small>{items === null ? 'Cargando…' : t.hint}</small>
          </Card>
        ))}
      </div>

      <h2 className={styles.sectionTitle}>Acciones rápidas</h2>
      <div className={styles.actions}>
        {actions.map((a) => (
          <Link key={a.title} to={a.to} className={styles.action}>
            <Icon name={a.icon} size={18} />
            <span>
              <strong>{a.title}</strong>
              <small>{a.hint}</small>
            </span>
            <Icon name="arrowUpRight" size={14} />
          </Link>
        ))}
      </div>

      <div className={styles.layout}>
        <Card className={styles.upcoming}>
          <div className={styles.upcomingHead}>
            <div>
              <h2>Próximas citas</h2>
              <small>{fullDate(today)}</small>
            </div>
            <Link to="/personal/agenda">Ver agenda</Link>
          </div>
          {items === null ? (
            <p className={styles.muted}>Cargando…</p>
          ) : pending.length === 0 ? (
            <p className={styles.muted}>No quedan citas pendientes para hoy.</p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Hora</th>
                    <th>Mascota</th>
                    <th>Motivo</th>
                    {isAdmin && <th>Profesional</th>}
                    <th>Estado</th>
                    <th>
                      <span className={styles.srOnly}>Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pending.slice(0, MAX_UPCOMING).map((a) => (
                    <tr key={a.id} className={a === current ? styles.currentRow : undefined}>
                      <td>
                        <strong>{a.start}</strong>
                        <small>30 min</small>
                      </td>
                      <td>
                        <span className={styles.pet}>
                          <PetAvatar name={a.petName} size={28} />
                          <span>
                            <Link to={`/personal/mascotas/${a.petId}`}>{a.petName}</Link>
                            <small>{a.clientName}</small>
                          </span>
                        </span>
                      </td>
                      <td>{a.reason}</td>
                      {isAdmin && <td>{a.vetName}</td>}
                      <td>
                        <Badge tone={STATUS_BADGE[a.status].tone}>{STATUS_BADGE[a.status].label}</Badge>
                      </td>
                      <td>
                        {!isAdmin && (
                          <Link to={`/personal/atencion/${a.id}?fecha=${a.date}`}>Registrar atención</Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pending.length > MAX_UPCOMING && (
            <p className={styles.muted}>
              Mostrando {MAX_UPCOMING} de {pending.length} pendientes ·{' '}
              <Link to="/personal/agenda">ver todas</Link>
            </p>
          )}
        </Card>

        <aside className={styles.side}>
          <Card tone="deep" className={styles.reception}>
            <span className={styles.eyebrow}>Ahora en recepción</span>
            {current ? (
              <>
                <div className={styles.receptionPet}>
                  <PetAvatar name={current.petName} size={48} />
                  <div>
                    <strong>{current.petName}</strong>
                    <small>{current.clientName}</small>
                  </div>
                </div>
                <p>
                  {current.start} · {current.reason}
                </p>
                <p>{current.vetName}</p>
                <ButtonLink to={`/personal/mascotas/${current.petId}`} variant="secondary" icon="arrowRight">
                  Ver ficha de {current.petName}
                </ButtonLink>
              </>
            ) : (
              <p>{items === null ? 'Cargando…' : 'Nadie en espera por ahora.'}</p>
            )}
          </Card>

          {isAdmin && (
            <Card className={styles.team}>
              <h2>Tu equipo hoy</h2>
              {team.length === 0 ? (
                <p className={styles.muted}>Sin veterinarios activos.</p>
              ) : (
                <ul>
                  {team.map((v) => (
                    <li key={v.id}>
                      <PetAvatar name={v.name} size={32} />
                      <span className={styles.teamText}>
                        <strong>{v.name}</strong>
                        <small>
                          {v.count} {v.count === 1 ? 'cita' : 'citas'}
                        </small>
                      </span>
                      <Link to={`/personal/agenda?medico=${v.id}`}>Agenda</Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </aside>
      </div>
    </>
  )
}
