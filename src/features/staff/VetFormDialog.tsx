import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import { isValidEmail, isValidPassword } from '../auth/validation'
import styles from './CredentialsDialog.module.css'
import { createVet, generatePassword, updateVet, vetName, type StaffVet } from './vetsApi'

type Field = 'nombre' | 'apellido' | 'telefono' | 'email' | 'username' | 'password'
type Errors = Partial<Record<Field, string>>

interface VetFormDialogProps {
  /** Si se pasa, se editan sus datos; si no, se da de alta un veterinario con su usuario. */
  vet?: StaffVet
  /** Al dar de alta se devuelve también la contraseña inicial, para mostrarla. */
  onSaved: (vet: StaffVet, password?: string) => void
  onClose: () => void
}

export function VetFormDialog({ vet, onSaved, onClose }: VetFormDialogProps) {
  const editing = Boolean(vet)
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const get = (name: string) => String(data.get(name) ?? '').trim()

    const next: Errors = {}
    if (!get('nombre')) next.nombre = 'Obligatorio.'
    if (!get('apellido')) next.apellido = 'Obligatorios.'
    if (!get('telefono')) next.telefono = 'Obligatorio.'
    if (!isValidEmail(get('email'))) next.email = 'Introduce un correo válido.'
    if (!editing) {
      const username = get('username')
      if (username.length < 3 || username.length > 50) next.username = 'Entre 3 y 50 caracteres.'
      else if (/\s/.test(username)) next.username = 'Sin espacios.'
      if (!isValidPassword(password)) next.password = 'Entre 8 y 72 caracteres, con una mayúscula y un número.'
    }
    setErrors(next)
    setFormError('')
    if (Object.keys(next).length) return

    const input = {
      nombre: get('nombre'),
      apellido: get('apellido'),
      telefono: get('telefono'),
      direccion: get('direccion'),
      email: get('email'),
    }
    setSaving(true)
    try {
      if (vet) onSaved(await updateVet(vet.medicoId, input))
      else onSaved(await createVet({ ...input, username: get('username'), password }), password)
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'No pudimos guardar el veterinario.')
      setSaving(false)
    }
  }

  return (
    <Dialog
      title={vet ? `Editar a ${vetName(vet)}` : 'Nuevo veterinario'}
      description={
        vet
          ? 'Datos de contacto. El usuario y la contraseña no se cambian aquí.'
          : 'Se creará también su usuario para iniciar sesión con el rol de veterinario.'
      }
      icon="stethoscope"
      onClose={onClose}
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.row}>
          <TextField label="Nombre *" name="nombre" defaultValue={vet?.nombre} autoComplete="off" maxLength={100} error={errors.nombre} />
          <TextField label="Apellidos *" name="apellido" defaultValue={vet?.apellido} autoComplete="off" maxLength={100} error={errors.apellido} />
        </div>
        <div className={styles.row}>
          <TextField
            label="Teléfono *"
            name="telefono"
            type="tel"
            defaultValue={vet?.telefono ?? ''}
            autoComplete="off"
            maxLength={100}
            error={errors.telefono}
          />
          <TextField
            label="Correo electrónico *"
            name="email"
            type="email"
            defaultValue={vet?.email}
            autoComplete="off"
            maxLength={100}
            error={errors.email}
          />
        </div>
        <TextField label="Dirección" name="direccion" defaultValue={vet?.direccion ?? ''} autoComplete="off" maxLength={100} />

        {!editing && (
          <>
            <TextField
              label="Usuario *"
              name="username"
              autoComplete="off"
              placeholder="dra.martinez"
              maxLength={50}
              error={errors.username}
            />
            <div className={styles.passwordRow}>
              <TextField
                label="Contraseña inicial *"
                name="password"
                type="text"
                autoComplete="off"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                maxLength={72}
                error={errors.password}
              />
              <Button type="button" variant="secondary" icon="lock" onClick={() => setPassword(generatePassword())}>
                Generar
              </Button>
            </div>
            <p className={styles.warning}>
              Entrégasela al veterinario: podrá cambiarla desde "Cambiar contraseña" al entrar.
            </p>
          </>
        )}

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
            {saving ? 'Guardando…' : vet ? 'Guardar cambios' : 'Dar de alta'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
