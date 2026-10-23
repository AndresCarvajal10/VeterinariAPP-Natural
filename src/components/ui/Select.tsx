import { useId, type SelectHTMLAttributes } from 'react'
import { Icon } from './Icon'
import styles from './Select.module.css'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** Si se omite, el select se muestra sin etiqueta visible (usa `aria-label`). */
  label?: string
}

export function Select({ label, children, className, ...rest }: SelectProps) {
  const id = useId()
  return (
    <div className={`${styles.field} ${className ?? ''}`}>
      {label && (
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
      )}
      <div className={styles.control}>
        <select id={id} className={styles.select} {...rest}>
          {children}
        </select>
        <Icon name="chevronDown" size={16} className={styles.chevron} />
      </div>
    </div>
  )
}
