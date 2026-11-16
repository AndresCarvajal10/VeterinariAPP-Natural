import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppData } from '../../app/AppDataContext'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { Tabs } from '../../components/ui/Tabs'
import type { AppNotification } from '../../types'
import { dayAndMonth, todayIso } from '../../utils/date'
import { joinNames } from '../../utils/text'
import styles from './NotificationsPage.module.css'

type Filter = 'todas' | 'sin-leer' | 'citas' | 'cuidados'

const matches: Record<Filter, (n: AppNotification) => boolean> = {
  todas: () => true,
  'sin-leer': (n) => !n.read,
  citas: (n) => n.kind === 'cita',
  cuidados: (n) => n.kind === 'cuidado',
}

const LIVE_LABEL = {
  open: 'Conectado: te avisamos al momento.',
  connecting: 'Conectando los avisos en tiempo real…',
  closed: 'Avisos en tiempo real no disponibles. Recarga la página para reintentar.',
} as const

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markAllRead,
    liveStatus,
    pets,
    appointmentsStatus,
    appointmentsError,
    reloadAppointments,
  } = useAppData()
  const { tutor } = useSession()
  const [filter, setFilter] = useState<Filter>('todas')
  const today = todayIso()

  const groups = [
    { id: 'ahora', label: 'Recibidas ahora' },
    { id: 'hoy', label: `Hoy · ${dayAndMonth(today)}` },
    { id: 'proximas', label: 'Próximas citas' },
    { id: 'recientes', label: 'Cambios recientes' },
  ] as const

  const count = (f: Filter) => notifications.filter(matches[f]).length
  const visible = notifications.filter(matches[filter])
  const petNames = joinNames(pets.map((p) => p.name))

  return (
    <>
      <PageHeader
        title="Sus cuidados, siempre al día."
        subtitle={
          petNames
            ? `Recordatorios y novedades de ${petNames}, en un solo lugar.`
            : 'Recordatorios y novedades de tus mascotas, en un solo lugar.'
        }
        action={
          <Button
            variant="secondary"
            icon="doubleCheck"
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            Marcar todas como leídas
          </Button>
        }
      />

      <div className={styles.layout}>
        <Card className={styles.feed}>
          <div className={styles.tabs}>
            <Tabs
              variant="pills"
              label="Filtrar notificaciones"
              value={filter}
              onChange={setFilter}
              tabs={[
                { id: 'todas', label: `Todas (${count('todas')})` },
                { id: 'sin-leer', label: `Sin leer (${count('sin-leer')})` },
                { id: 'citas', label: `Citas (${count('citas')})` },
                { id: 'cuidados', label: `Cuidados (${count('cuidados')})` },
              ]}
            />
          </div>

          {appointmentsStatus === 'loading' && (
            <p className={styles.empty} role="status">
              Cargando tus novedades…
            </p>
          )}
          {appointmentsStatus === 'error' && (
            <p className={styles.empty} role="alert">
              {appointmentsError}{' '}
              <Button variant="secondary" onClick={() => void reloadAppointments()}>
                Reintentar
              </Button>
            </p>
          )}
          {appointmentsStatus === 'ready' && visible.length === 0 && (
            <p className={styles.empty}>No hay notificaciones aquí.</p>
          )}

          {groups.map((group) => {
            const items = visible.filter((n) => n.group === group.id)
            if (items.length === 0) return null
            return (
              <section key={group.id}>
                <h2 className={styles.group}>{group.label}</h2>
                <ul className={styles.list}>
                  {items.map((n) => (
                    <li key={n.id} className={`${styles.item} ${n.read ? '' : styles.unread}`}>
                      <span className={styles.icon}>
                        <Icon name={n.icon} size={18} />
                      </span>
                      <div className={styles.body}>
                        <div className={styles.line}>
                          <strong>{n.title}</strong>
                          <span className={styles.time}>
                            {n.timeLabel}
                            {!n.read && <span className={styles.dot} aria-label="Sin leer" />}
                          </span>
                        </div>
                        <p>{n.body}</p>
                        {n.action?.to && <Link to={n.action.to}>{n.action.label} →</Link>}
                        {n.action?.href && <a href={n.action.href}>{n.action.label} →</a>}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}

          {visible.length > 0 && (
            <p className={styles.end}>
              <Icon name="checkCircle" size={14} />
              Estas son todas tus novedades.
            </p>
          )}
        </Card>

        <aside className={styles.side}>
          <Card tone="deep" className={styles.summary}>
            <Icon name="bell" size={22} />
            <h2>Lo importante, cerca.</h2>
            <p>
              {unreadCount === 0
                ? 'Estás al día: no tienes novedades sin leer.'
                : `Tienes ${unreadCount} ${unreadCount === 1 ? 'novedad' : 'novedades'} sin leer sobre el bienestar de tus mascotas.`}
            </p>
            <hr />
            <small>
              {petNames ? `Solo información de ${petNames}.` : 'Solo información de tus mascotas.'}
            </small>
          </Card>

          {/* El backend aún no guarda preferencias ni envía correos: se explica cómo funcionan los avisos. */}
          <Card className={styles.prefs}>
            <h2>Cómo te avisamos</h2>
            <p className={styles.live}>
              <span className={`${styles.liveDot} ${styles[liveStatus]}`} aria-hidden="true" />
              {LIVE_LABEL[liveStatus]}
            </p>
            <p className={styles.muted}>
              Mientras tengas Vetalia abierto, te avisamos al momento cuando se registra una cita
              para tus mascotas. Los recordatorios se basan en tus citas de las próximas dos
              semanas.
            </p>
            <hr />
            <p className={styles.muted}>Correo de contacto</p>
            <strong className={styles.email}>{tutor.email}</strong>
          </Card>

          <p className={styles.privacy}>
            <Icon name="lock" size={14} />
            Tu centro de notificaciones es privado. Ningún otro tutor puede verlo.
          </p>
        </aside>
      </div>
    </>
  )
}
