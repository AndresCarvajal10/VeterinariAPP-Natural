import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAppData } from '../../app/AppDataContext'
import { CLINIC, tutor } from '../../data/mock'
import { Icon } from '../ui/Icon'
import { Logo } from '../ui/Logo'
import styles from './AppShell.module.css'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `${styles.navLink} ${isActive ? styles.active : ''}`

export function AppShell() {
  const { unreadCount } = useAppData()
  const initials = `${tutor.firstName[0]}${tutor.lastName[0]}`

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/inicio" aria-label="Vetalia, ir al inicio" className={styles.logo}>
            <Logo tone="dark" />
          </Link>

          <nav className={styles.nav} aria-label="Principal">
            <NavLink to="/inicio" className={navClass}>
              Inicio
            </NavLink>
            <NavLink to="/mis-citas" className={navClass}>
              Mis citas
            </NavLink>
            <NavLink to="/notificaciones" className={navClass}>
              Notificaciones
              {unreadCount > 0 && <span className={styles.count}>{unreadCount}</span>}
            </NavLink>
          </nav>

          <div className={styles.user}>
            <span className={styles.userAvatar}>{initials}</span>
            <span className={styles.userText}>
              <strong>
                {tutor.firstName} {tutor.lastName}
              </strong>
              <small>Mi espacio personal</small>
            </span>
            <Icon name="chevronDown" size={14} className={styles.userChevron} />
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <span>© 2026 Vetalia · Cuidamos de tu familia</span>
        <span className={styles.footerLinks}>
          <span>Clínica {CLINIC}</span>
          <a href="#ayuda">Ayuda</a>
          <a href="#privacidad">Privacidad</a>
        </span>
      </footer>
    </div>
  )
}
