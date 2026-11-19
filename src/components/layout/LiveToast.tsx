import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useInbox } from '../../app/InboxContext'
import { Icon } from '../ui/Icon'
import styles from './LiveToast.module.css'

const TOAST_MS = 8000

/** Aviso emergente cuando llega una notificación en tiempo real (zona del tutor y del personal). */
export function LiveToast({ to, label }: { to: string; label: string }) {
  const { toast, dismissToast } = useInbox()

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(dismissToast, TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [toast, dismissToast])

  if (!toast) return null
  return (
    <div className={styles.toast} role="status" aria-live="polite">
      <Icon name="bell" size={18} />
      <div className={styles.toastBody}>
        <strong>{toast.title}</strong>
        <span>{toast.body}</span>
        <Link to={to} onClick={dismissToast}>
          {label} →
        </Link>
      </div>
      <button type="button" className={styles.toastClose} onClick={dismissToast} aria-label="Cerrar aviso">
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}
