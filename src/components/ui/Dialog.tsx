import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'
import styles from './Dialog.module.css'

interface DialogProps {
  title: string
  description?: string
  icon?: IconName
  tone?: 'default' | 'danger'
  onClose: () => void
  children: ReactNode
}

/** Ventana modal nativa (<dialog>): Escape y clic fuera la cierran. */
export function Dialog({ title, description, icon, tone = 'default', onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className={styles.heading}>
        {icon ? (
          <span className={`${styles.symbol} ${styles[tone]}`}>
            <Icon name={icon} size={24} />
          </span>
        ) : (
          <span />
        )}
        <button type="button" className={styles.close} onClick={onClose} aria-label="Cerrar">
          <Icon name="close" size={20} />
        </button>
      </div>
      <div className={styles.intro}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {children}
    </dialog>
  )
}
