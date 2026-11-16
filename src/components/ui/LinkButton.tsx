import type { ButtonHTMLAttributes } from 'react'
import styles from './LinkButton.module.css'

/** Enlace de texto para acciones cuyo destino aún no está definido en el diseño. */
export function LinkButton({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`${styles.link} ${className ?? ''}`} {...rest} />
}
