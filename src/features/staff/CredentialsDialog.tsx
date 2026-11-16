import { useState } from 'react'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Icon } from '../../components/ui/Icon'
import styles from './CredentialsDialog.module.css'

interface CredentialsDialogProps {
  title: string
  description: string
  username: string
  password: string
  /** Etiqueta de la contraseña, p. ej. "Contraseña temporal" o "Contraseña inicial". */
  passwordLabel?: string
  /** Aviso bajo los datos (por defecto: que no se podrá volver a consultar). */
  note?: string
  /** Si se pasa, muestra un botón para ir a la ficha. */
  recordLink?: { to: string; label: string }
  onClose: () => void
}

/**
 * Muestra el usuario y la contraseña recién creados para entregárselos a su dueño. El backend no
 * permite volver a consultar la contraseña, así que hay que copiarla ahora.
 */
export function CredentialsDialog({
  title,
  description,
  username,
  password,
  passwordLabel = 'Contraseña temporal',
  note = 'Esta contraseña no se podrá volver a consultar. Si se pierde, habrá que restablecerla.',
  recordLink,
  onClose,
}: CredentialsDialogProps) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Dialog title={title} description={description} icon="lock" onClose={onClose}>
      <dl className={styles.data}>
        <div>
          <dt>Usuario</dt>
          <dd>{username}</dd>
        </div>
        <div>
          <dt>{passwordLabel}</dt>
          <dd className={styles.password}>{password}</dd>
        </div>
      </dl>
      <p className={styles.warning} role="note">
        <Icon name="shield" size={16} />
        {note}
      </p>
      <div className={styles.actions}>
        <Button
          type="button"
          variant="secondary"
          icon={copied ? 'check' : 'clipboard'}
          onClick={() => void copy()}
        >
          {copied ? 'Copiada' : 'Copiar contraseña'}
        </Button>
        {recordLink ? (
          <ButtonLink to={recordLink.to} icon="arrowRight">
            {recordLink.label}
          </ButtonLink>
        ) : (
          <Button type="button" onClick={onClose}>
            Hecho
          </Button>
        )}
      </div>
    </Dialog>
  )
}
