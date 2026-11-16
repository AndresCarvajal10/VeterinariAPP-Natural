import { useState } from 'react'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Icon } from '../../components/ui/Icon'
import { clientName, type TempPasswordResult } from './clientsApi'
import styles from './TempPasswordDialog.module.css'

interface TempPasswordDialogProps {
  result: TempPasswordResult
  /** Título según el caso: alta de un tutor o contraseña restablecida. */
  title: string
  /** Si se pasa, muestra un botón para ir a la ficha del tutor. */
  showRecordLink?: boolean
  onClose: () => void
}

/**
 * Muestra la contraseña temporal de un tutor. El backend solo la devuelve una vez, así que el
 * personal debe entregársela ahora; al entrar con ella, el tutor tendrá que cambiarla.
 */
export function TempPasswordDialog({ result, title, showRecordLink, onClose }: TempPasswordDialogProps) {
  const [copied, setCopied] = useState(false)
  const { client, tempPassword } = result

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(tempPassword)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Dialog
      title={title}
      description={`Entrega estos datos a ${clientName(client)}. Al iniciar sesión tendrá que elegir su propia contraseña.`}
      icon="lock"
      onClose={onClose}
    >
      <dl className={styles.data}>
        <div>
          <dt>Usuario</dt>
          <dd>{client.username}</dd>
        </div>
        <div>
          <dt>Contraseña temporal</dt>
          <dd className={styles.password}>{tempPassword}</dd>
        </div>
      </dl>
      <p className={styles.warning} role="note">
        <Icon name="shield" size={16} />
        Esta contraseña no se podrá volver a consultar. Si se pierde, habrá que restablecerla.
      </p>
      <div className={styles.actions}>
        <Button type="button" variant="secondary" icon={copied ? 'check' : 'clipboard'} onClick={() => void copy()}>
          {copied ? 'Copiada' : 'Copiar contraseña'}
        </Button>
        {showRecordLink ? (
          <ButtonLink to={`/personal/tutores/${client.clienteId}`} icon="arrowRight">
            Ir a su ficha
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
