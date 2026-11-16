import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import { isValidEmail, MAX_EMAIL_LENGTH } from '../auth/validation'
import { createClient, type TempPasswordResult } from './clientsApi'
import styles from './TempPasswordDialog.module.css'

type Field = 'nombre' | 'apellido' | 'telefono' | 'email'
type Errors = Partial<Record<Field, string>>

interface NewClientDialogProps {
  onCreated: (result: TempPasswordResult) => void
  onClose: () => void
}

/**
 * Alta de un tutor desde la clínica. Como en el registro web, el correo (en minúsculas) hace de
 * usuario, para que el tutor entre siempre con su correo. La contraseña la genera el sistema.
 */
export function NewClientDialog({ onCreated, onClose }: NewClientDialogProps) {
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const get = (name: string) => String(data.get(name) ?? '').trim()
    const email = get('email').toLowerCase()

    const next: Errors = {}
    if (!get('nombre')) next.nombre = 'Obligatorio.'
    if (!get('apellido')) next.apellido = 'Obligatorios.'
    if (!get('telefono')) next.telefono = 'Obligatorio.'
    if (!isValidEmail(email)) next.email = 'Introduce un correo válido.'
    else if (email.length > MAX_EMAIL_LENGTH) next.email = `Máximo ${MAX_EMAIL_LENGTH} caracteres.`
    setErrors(next)
    setFormError('')
    if (Object.keys(next).length) return

    setSaving(true)
    try {
      onCreated(
        await createClient({
          nombre: get('nombre'),
          apellido: get('apellido'),
          telefono: get('telefono'),
          direccion: get('direccion'),
          email,
          username: email,
        }),
      )
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'No pudimos registrar al tutor.')
      setSaving(false)
    }
  }

  return (
    <Dialog
      title="Nuevo tutor"
      description="Registra al propietario. El sistema le asignará una contraseña temporal que tendrá que cambiar al entrar."
      icon="user"
      onClose={onClose}
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.row}>
          <TextField label="Nombre *" name="nombre" autoComplete="off" maxLength={100} error={errors.nombre} />
          <TextField label="Apellidos *" name="apellido" autoComplete="off" maxLength={100} error={errors.apellido} />
        </div>
        <TextField
          label="Correo electrónico *"
          name="email"
          type="email"
          icon="mail"
          autoComplete="off"
          maxLength={MAX_EMAIL_LENGTH}
          error={errors.email}
        />
        <p className={styles.warning}>Será también su usuario para iniciar sesión.</p>
        <TextField
          label="Teléfono *"
          name="telefono"
          type="tel"
          icon="phone"
          autoComplete="off"
          maxLength={100}
          error={errors.telefono}
        />
        <TextField label="Dirección" name="direccion" autoComplete="off" maxLength={100} />

        {formError && (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        )}

        <div className={styles.actions}>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" icon="check" disabled={saving}>
            {saving ? 'Registrando…' : 'Registrar tutor'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
