import { NavLink, Outlet } from 'react-router-dom'
import { useInbox } from '../../app/InboxContext'
import { useSession } from '../../app/SessionContext'
import { CLINIC } from '../../data/mock'
import { fullDate, todayIso } from '../../utils/date'
import { Icon } from '../ui/Icon'
import { Logo } from '../ui/Logo'
import { LiveToast } from './LiveToast'
import styles from './StaffShell.module.css'

const ROLE_LABEL = { ADMIN: 'Administración', VETERINARIO: 'Veterinario/a', CLIENTE: 'Tutor' } as const

const navClass = ({ isActive }: { isActive: boolean }) =>
  `${styles.navLink} ${isActive ? styles.active : ''}`

/** Estructura de la zona del personal (veterinarios y administración), según el diseño. */
export function StaffShell() {
  const { user, tutor, logout } = useSession()
  const { unread } = useInbox()
  const initials = `${tutor.firstName.charAt(0)}${tutor.lastName.charAt(0)}`.toUpperCase()

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <Logo tone="dark" />
        <div className={styles.clinic}>
          <Icon name="mapPin" size={16} />
          <span>Clínica {CLINIC}</span>
        </div>
        <p className={styles.section}>Espacio de trabajo</p>
        <nav className={styles.nav} aria-label="Zona del personal">
          <NavLink to="/personal/panel" className={navClass}>
            <Icon name="heartPulse" size={18} />
            Panel principal
          </NavLink>
          <NavLink to="/personal/agenda" className={navClass}>
            <Icon name="calendarDays" size={18} />
            Agenda
          </NavLink>
          <NavLink to="/personal/avisos" className={navClass}>
            <Icon name="bell" size={18} />
            Avisos
            {unread > 0 && (
              <span className={styles.count} aria-label={`${unread} sin leer`}>
                {unread}
              </span>
            )}
          </NavLink>
          <NavLink to="/personal/tutores" className={navClass}>
            <Icon name="user" size={18} />
            Tutores
          </NavLink>
          <NavLink to="/personal/reportes" className={navClass}>
            <Icon name="clipboard" size={18} />
            Reportes
          </NavLink>
          <NavLink to="/personal/horarios" className={navClass}>
            <Icon name="clock" size={18} />
            Horarios
          </NavLink>
          {user.role === 'ADMIN' && (
            <NavLink to="/personal/equipo" className={navClass}>
              <Icon name="stethoscope" size={18} />
              Equipo
            </NavLink>
          )}
        </nav>
        <NavLink to="/cambiar-contrasena" className={`${styles.navLink} ${styles.bottomLink}`}>
          <Icon name="lock" size={16} />
          Cambiar contraseña
        </NavLink>
        <button type="button" className={styles.logout} onClick={logout}>
          <Icon name="arrowRight" size={16} />
          Cerrar sesión
        </button>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <span className={styles.today}>{fullDate(todayIso())}</span>
          <div className={styles.user}>
            <span className={styles.avatar}>{initials}</span>
            <span className={styles.userText}>
              <strong>
                {tutor.firstName} {tutor.lastName}
              </strong>
              <small>{ROLE_LABEL[user.role]}</small>
            </span>
          </div>
        </header>
        <main className={styles.content}>
          <Outlet />
        </main>
        <LiveToast to="/personal/avisos" label="Ver mis avisos" />
      </div>
    </div>
  )
}
