import type { ReactNode } from 'react'
import styles from './Badge.module.css'

interface BadgeProps {
  tone?: 'success' | 'neutral' | 'danger' | 'onDark'
  children: ReactNode
}

export function Badge({ tone = 'success', children }: BadgeProps) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>
}
