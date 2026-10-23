import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import styles from './PageHeader.module.css'

interface PageHeaderProps {
  title: string
  subtitle?: string
  /** Migas de pan, ej. [{label:'Mis citas', to:'/mis-citas'}, {label:'Nueva reserva'}] */
  breadcrumb?: { label: string; to?: string }[]
  action?: ReactNode
}

export function PageHeader({ title, subtitle, breadcrumb, action }: PageHeaderProps) {
  return (
    <div className={styles.header}>
      <div className={styles.text}>
        {breadcrumb && (
          <nav aria-label="Ruta" className={styles.breadcrumb}>
            {breadcrumb.map((item, i) => (
              <span key={item.label}>
                {i > 0 && ' / '}
                {item.to ? <Link to={item.to}>{item.label}</Link> : item.label}
              </span>
            ))}
          </nav>
        )}
        <h1 className={styles.title}>{title}</h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
