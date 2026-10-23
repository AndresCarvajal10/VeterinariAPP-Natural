import { Icon } from './Icon'
import styles from './Logo.module.css'

interface LogoProps {
  /** `light` sobre fondos oscuros (hero), `dark` sobre fondos claros (cabecera). */
  tone?: 'light' | 'dark'
}

/** Placeholder: sustituir por el SVG real exportado de Figma. */
export function Logo({ tone = 'light' }: LogoProps) {
  return (
    <span className={`${styles.logo} ${styles[tone]}`}>
      <span className={styles.mark}>
        <Icon name="paw" size={18} />
      </span>
      vetalia
    </span>
  )
}
