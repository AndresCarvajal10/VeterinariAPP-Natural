import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAppData } from '../../app/AppDataContext'
import { useSession } from '../../app/SessionContext'
import { CLINIC } from '../../data/mock'
import { Icon } from '../ui/Icon'
import { Logo } from '../ui/Logo'
import styles from './AppShell.module.css'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `${styles.navLink} ${isActive ? styles.active : ''}`

export function AppShell() {
  const { unreadCount } = useAppData()
  const { tutor, logout } = useSession()
  const initials = `${tutor.firstName.charAt(0)}${tutor.lastName.charAt(0)}`.toUpperCase()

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
            <NavLink to="/mis-mascotas" className={navClass}>
              Mis mascotas
            </NavLink>
            <NavLink to="/notificaciones" className={navClass}>
              Notificaciones
              {unreadCount > 0 && <span className={styles.count}>{unreadCount}</span>}
            </NavLink>
          </nav>

          <UserMenu
            initials={initials}
            name={`${tutor.firstName} ${tutor.lastName}`}
            email={tutor.email}
            onLogout={logout}
          />
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <LiveToast />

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

const TOAST_MS = 8000

/** Aviso emergente cuando llega una notificación en tiempo real. */
function LiveToast() {
  const { toast, dismissToast } = useAppData()

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(dismissToast, TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [toast, dismissToast])

  if (!toast) return null
  return (
    <div className={styles.toast} role="status" aria-live="polite">
      <Icon name="bell" size={18} />
      <div className={styles.toastBody}>
        <strong>{toast.title}</strong>
        <span>{toast.body}</span>
        <Link to="/mis-citas" onClick={dismissToast}>
          Ver mis citas →
        </Link>
      </div>
      <button type="button" className={styles.toastClose} onClick={dismissToast} aria-label="Cerrar aviso">
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}

interface UserMenuProps {
  initials: string
  name: string
  email: string
  onLogout: () => void
}

function UserMenu({ initials, name, email, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Se cierra al elegir una opción, al pulsar fuera o con Escape.
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={styles.user} ref={ref}>
      <button
        type="button"
        className={styles.userButton}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
      >
        <span className={styles.userAvatar}>{initials}</span>
        <span className={styles.userText}>
          <strong>{name}</strong>
          <small>Mi espacio personal</small>
        </span>
        <Icon name="chevronDown" size={14} className={styles.userChevron} />
      </button>

      {open && (
        <div className={styles.menu}>
          <div className={styles.menuHead}>
            <strong>{name}</strong>
            <small>{email}</small>
          </div>
          <Link to="/mi-perfil" className={styles.menuItem} onClick={() => setOpen(false)}>
            <Icon name="edit" size={16} />
            Mi perfil
          </Link>
          <Link to="/mis-mascotas" className={styles.menuItem} onClick={() => setOpen(false)}>
            <Icon name="paw" size={16} />
            Mis mascotas
          </Link>
          <Link to="/cambiar-contrasena" className={styles.menuItem} onClick={() => setOpen(false)}>
            <Icon name="lock" size={16} />
            Cambiar contraseña
          </Link>
          <button type="button" className={styles.menuItem} onClick={onLogout}>
            <Icon name="arrowRight" size={16} />
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  )
}
