import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { Icon, type IconName } from './Icon'
import styles from './Button.module.css'

type Variant = 'primary' | 'secondary' | 'danger' | 'dangerText'

interface Common {
  icon?: IconName
  variant?: Variant
  /** Ocupa todo el ancho disponible (por defecto se ajusta al contenido). */
  block?: boolean
  children: ReactNode
}

const classes = ({ variant = 'primary', block }: Common, className?: string) =>
  [styles.button, styles[variant], block ? styles.block : '', className ?? '']
    .filter(Boolean)
    .join(' ')

export function Button({
  icon,
  variant,
  block,
  children,
  className,
  ...rest
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={classes({ variant, block, children }, className)} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}

export function ButtonLink({
  icon,
  variant,
  block,
  children,
  className,
  ...rest
}: Common & LinkProps) {
  return (
    <Link className={classes({ variant, block, children }, className)} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </Link>
  )
}
