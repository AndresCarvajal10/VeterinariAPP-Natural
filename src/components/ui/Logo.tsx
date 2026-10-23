import { Icon } from './Icon'
import styles from './Logo.module.css'

/** Placeholder: sustituir por el SVG real exportado de Figma. */
export function Logo() {
  return (
    <span className={styles.logo}>
      <span className={styles.mark}>
        <Icon name="paw" size={18} />
      </span>
      vetalia
    </span>
  )
}
