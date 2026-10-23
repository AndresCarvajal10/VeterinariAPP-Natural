import type { InputHTMLAttributes, ReactNode } from 'react'
import { Icon } from './Icon'
import styles from './Checkbox.module.css'

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  children: ReactNode
  error?: string
}

export function Checkbox({ children, error, ...rest }: CheckboxProps) {
  return (
    <div>
      <label className={styles.checkbox}>
        <input type="checkbox" className={styles.input} {...rest} />
        <span className={styles.box}>
          <Icon name="check" size={12} strokeWidth={3} />
        </span>
        <span>{children}</span>
      </label>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
