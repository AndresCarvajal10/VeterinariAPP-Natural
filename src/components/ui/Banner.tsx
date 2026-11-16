import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'
import styles from './Banner.module.css'

interface BannerProps {
  icon: IconName
  children: ReactNode
  /** Contenido alineado a la derecha (p. ej. el código de la cita). */
  aside?: ReactNode
}

export function Banner({ icon, children, aside }: BannerProps) {
  return (
    <div className={styles.banner}>
      <Icon name={icon} size={18} />
      <span className={styles.text}>{children}</span>
      {aside && <span className={styles.aside}>{aside}</span>}
    </div>
  )
}
