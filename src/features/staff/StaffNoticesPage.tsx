import { Link } from 'react-router-dom'
import { useInbox } from '../../app/InboxContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { NoticePreferences } from '../notifications/NoticePreferences'
import styles from './StaffNoticesPage.module.css'

const LIVE_LABEL = {
  open: 'Conectado: los avisos llegan al momento.',
  connecting: 'Conectando los avisos en tiempo real…',
  closed: 'Avisos en tiempo real no disponibles. Recarga la página para reintentar.',
} as const

/** Bandeja de avisos del personal: citas agendadas, canceladas o reprogramadas (CIT-09). */
export function StaffNoticesPage() {
  const { notices, unread, status, reload, markRead, markAllRead, liveStatus } = useInbox()

  return (
    <>
      <PageHeader
        title="Avisos"
        subtitle="Cambios en las citas de tu agenda, aunque no estuvieras conectado."
        action={
          <Button variant="secondary" icon="doubleCheck" onClick={() => void markAllRead()} disabled={unread === 0}>
            Marcar todos como leídos
          </Button>
        }
      />

      <div className={styles.layout}>
        <Card className={styles.feed}>
          {status === 'loading' && (
            <p className={styles.empty} role="status">
              Cargando avisos…
            </p>
          )}
          {status === 'error' && (
            <p className={styles.empty} role="alert">
              No pudimos cargar los avisos.{' '}
              <Button variant="secondary" onClick={() => void reload()}>
                Reintentar
              </Button>
            </p>
          )}
          {status === 'ready' && notices.length === 0 && (
            <p className={styles.empty}>Todavía no tienes avisos.</p>
          )}
          {notices.length > 0 && (
            <ul className={styles.list}>
              {notices.map((n) => (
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
                      {n.appointmentDate && (
                        <Link to={`/personal/agenda?fecha=${n.appointmentDate}`}>Ver ese día en la agenda →</Link>
                      )}
                      {!n.read && (
                        <button type="button" className={styles.markRead} onClick={() => void markRead(n.noticeId)}>
                          Marcar como leído
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <aside className={styles.side}>
          <Card className={styles.prefs}>
            <h2>Cómo te avisamos</h2>
            <p className={styles.live}>
              <span className={`${styles.liveDot} ${styles[liveStatus]}`} aria-hidden="true" />
              {LIVE_LABEL[liveStatus]}
            </p>
            <hr />
            <NoticePreferences />
          </Card>
        </aside>
      </div>
    </>
  )
}
