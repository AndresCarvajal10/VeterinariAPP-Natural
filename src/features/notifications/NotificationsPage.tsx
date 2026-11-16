import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppData } from '../../app/AppDataContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { LinkButton } from '../../components/ui/LinkButton'
import { Tabs } from '../../components/ui/Tabs'
import { Toggle } from '../../components/ui/Toggle'
import { useSession } from '../../app/SessionContext'
import type { AppNotification } from '../../types'
import styles from './NotificationsPage.module.css'

type Filter = 'todas' | 'sin-leer' | 'citas' | 'cuidados'

const matches: Record<Filter, (n: AppNotification) => boolean> = {
  todas: () => true,
  'sin-leer': (n) => !n.read,
  citas: (n) => n.kind === 'cita',
  cuidados: (n) => n.kind === 'cuidado',
}

const groups = [
  { id: 'hoy', label: 'Hoy · 22 de octubre' },
  { id: 'semana', label: 'Esta semana' },
] as const

export function NotificationsPage() {
  const { notifications, unreadCount, markAllRead } = useAppData()
  const { tutor } = useSession()
  const [filter, setFilter] = useState<Filter>('todas')
  const [prefs, setPrefs] = useState({ reminders: true, confirmations: true, tips: false })
  const [saved, setSaved] = useState(false)

  const count = (f: Filter) => notifications.filter(matches[f]).length
  const visible = notifications.filter(matches[filter])

  const updatePref = (key: keyof typeof prefs) => (value: boolean) => {
    setPrefs((p) => ({ ...p, [key]: value }))
    setSaved(false)
  }

  return (
    <>
      <PageHeader
        title="Sus cuidados, siempre al día."
        subtitle="Recordatorios y novedades de Luna y Nube, en un solo lugar."
        action={
          <Button variant="secondary" icon="doubleCheck" onClick={markAllRead}>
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

          {visible.length === 0 && <p className={styles.empty}>No hay notificaciones aquí.</p>}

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

          <p className={styles.end}>
            <Icon name="checkCircle" size={14} />
            Estas son todas tus novedades de esta semana.
          </p>
        </Card>

        <aside className={styles.side}>
          <Card tone="deep" className={styles.summary}>
            <Icon name="bell" size={22} />
            <h2>Lo importante, cerca.</h2>
            <p>
              Tienes {unreadCount} novedades sin leer sobre el bienestar de tus mascotas.
            </p>
            <hr />
            <small>Solo información de Luna y Nube.</small>
          </Card>

          <Card className={styles.prefs}>
            <h2>A tu manera</h2>
            <p className={styles.muted}>Elige cómo acompañarte entre visitas.</p>
            <Toggle
              label="Recordatorios de citas"
              checked={prefs.reminders}
              onChange={updatePref('reminders')}
            />
            <Toggle
              label="Confirmaciones por email"
              checked={prefs.confirmations}
              onChange={updatePref('confirmations')}
            />
            <Toggle
              label="Consejos de cuidado"
              checked={prefs.tips}
              onChange={updatePref('tips')}
            />
            <hr />
            <p className={styles.muted}>Correo de contacto</p>
            <strong className={styles.email}>{tutor.email}</strong>
            <LinkButton onClick={() => setSaved(true)}>
              {saved ? 'Preferencias guardadas' : 'Guardar preferencias'}
            </LinkButton>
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
