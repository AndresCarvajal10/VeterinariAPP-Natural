import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppData } from '../../app/AppDataContext'
import { useInbox } from '../../app/InboxContext'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { Tabs } from '../../components/ui/Tabs'
import type { AppNotification } from '../../types'
import { dayAndMonth, todayIso } from '../../utils/date'
import { joinNames } from '../../utils/text'
import { NoticePreferences } from './NoticePreferences'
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
    markRead,
    markAllRead,
    pets,
    appointmentsStatus,
    appointmentsError,
    reloadAppointments,
  } = useAppData()
  const { tutor } = useSession()
  const { liveStatus } = useInbox()
  const [filter, setFilter] = useState<Filter>('todas')
  const today = todayIso()

  const groups = [
    { id: 'avisos', label: 'Avisos de tus citas' },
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
                        <div className={styles.links}>
                          {n.action?.to && <Link to={n.action.to}>{n.action.label} →</Link>}
                          {n.action?.href && <a href={n.action.href}>{n.action.label} →</a>}
                          {!n.read && (
                            <button type="button" className={styles.markRead} onClick={() => markRead(n.id)}>
                              Marcar como leída
                            </button>
                          )}
                        </div>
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

          {/* El backend guarda los avisos y las preferencias, pero aún no envía correos. */}
          <Card className={styles.prefs}>
            <h2>Cómo te avisamos</h2>
            <p className={styles.live}>
              <span className={`${styles.liveDot} ${styles[liveStatus]}`} aria-hidden="true" />
              {LIVE_LABEL[liveStatus]}
            </p>
            <p className={styles.muted}>
              Guardamos los avisos de tus citas (agendadas, canceladas o reprogramadas) para que los
              veas aunque no estuvieras conectado. Los recordatorios se basan en tus citas de las
              próximas dos semanas y en las vacunas pendientes.
            </p>
            <hr />
            <NoticePreferences />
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
