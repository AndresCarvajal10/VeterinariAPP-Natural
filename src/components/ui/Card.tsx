import type { HTMLAttributes } from 'react'
import styles from './Card.module.css'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'default' | 'deep' | 'sand'
}

export function Card({ tone = 'default', className, ...rest }: CardProps) {
  return <div className={`${styles.card} ${styles[tone]} ${className ?? ''}`} {...rest} />
}
