import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../ui/Icon'
import { Logo } from '../ui/Logo'
import styles from './AuthLayout.module.css'

interface AuthLayoutProps {
  /** Texto + enlace de la esquina superior derecha. */
  topPrompt?: string
  /** Enlace de la esquina superior derecha; se omite si no se pasa. */
  topLink?: { to: string; label: string }
  children: ReactNode
}

export function AuthLayout({ topPrompt, topLink, children }: AuthLayoutProps) {
  return (
    <div className={styles.layout}>
      <aside className={styles.hero}>
        <Logo />
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>Su bienestar, más cerca de ti</p>
          <h2 className={styles.heroTitle}>
            Tú les das amor. Nosotros te ayudamos a cuidarlos.
          </h2>
          <p className={styles.heroText}>
            Sus citas, sus cuidados y tu tranquilidad. Todo en tu espacio Vetalia.
          </p>
          <p className={styles.heroNote}>
            <Icon name="heart" size={16} />
            A tu lado, en cada etapa de su vida.
          </p>
        </div>
      </aside>

      <div className={styles.main}>
        {topLink ? (
          <p className={styles.topPrompt}>
            {topPrompt}{' '}
            <Link to={topLink.to}>
              {topLink.label} <Icon name="arrowUpRight" size={12} />
            </Link>
          </p>
        ) : (
          <span />
        )}
        <div className={styles.content}>{children}</div>
        <footer className={styles.footer}>
          <span>© 2026 Vetalia</span>
          <span className={styles.footerLinks}>
            <a href="#privacidad">Privacidad</a>
            <a href="#ayuda">Ayuda</a>
          </span>
        </footer>
      </div>
    </div>
  )
}
