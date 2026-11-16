import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import { updateProfile, type Profile } from './profileApi'
import styles from './ProfilePage.module.css'

type Field = 'nombre' | 'apellido' | 'telefono' | 'direccion'
type Errors = Partial<Record<Field, string>>

const MAX_LENGTH = 100

interface ClientFormProps {
  profile: Profile
  onSaved: (updated: Profile) => void
  /** true: lo usa el personal sobre un tutor (textos en tercera persona). */
  staff?: boolean
  disabled?: boolean
}

/**
 * Datos de contacto de un propietario: los edita el propio tutor (Mi perfil) o el personal.
 * El correo no se edita: es el usuario de acceso y el backend no lo actualiza al cambiar el email.
 */
export function ClientForm({ profile, onSaved, staff = false, disabled = false }: ClientFormProps) {
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const your = staff ? 'su' : 'tu'

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const get = (name: Field) => String(data.get(name) ?? '').trim()

    const next: Errors = {}
    if (!get('nombre')) next.nombre = `Introduce ${your} nombre.`
    if (!get('apellido')) next.apellido = `Introduce ${staff ? 'sus' : 'tus'} apellidos.`
    if (!get('telefono')) next.telefono = `Introduce ${your} teléfono.`
    if (!get('direccion')) next.direccion = `Introduce ${your} dirección.`
    setErrors(next)
    setFormError('')
    setSaved(false)
    if (Object.keys(next).length) return

    setSaving(true)
    try {
      const updated = await updateProfile(profile.clienteId, {
        nombre: get('nombre'),
        apellido: get('apellido'),
        telefono: get('telefono'),
        direccion: get('direccion'),
        email: profile.email,
      })
      onSaved(updated)
      setSaved(true)
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'No pudimos guardar los datos.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate onChange={() => setSaved(false)}>
      <fieldset className={styles.fieldset} disabled={disabled}>
        <div className={styles.row}>
          <TextField
            label="Nombre *"
            name="nombre"
            autoComplete={staff ? 'off' : 'given-name'}
            defaultValue={profile.nombre}
            maxLength={MAX_LENGTH}
            error={errors.nombre}
          />
          <TextField
            label="Apellidos *"
            name="apellido"
            autoComplete={staff ? 'off' : 'family-name'}
            defaultValue={profile.apellido}
            maxLength={MAX_LENGTH}
            error={errors.apellido}
          />
        </div>
        <TextField
          label="Teléfono móvil *"
          name="telefono"
          type="tel"
          icon="phone"
          autoComplete={staff ? 'off' : 'tel'}
          defaultValue={profile.telefono}
          maxLength={MAX_LENGTH}
          error={errors.telefono}
        />
        <TextField
          label="Dirección *"
          name="direccion"
          autoComplete={staff ? 'off' : 'street-address'}
          defaultValue={profile.direccion}
          maxLength={MAX_LENGTH}
          error={errors.direccion}
        />

        <div className={styles.fixed}>
          <span>Correo electrónico</span>
          <strong>
            <Icon name="mail" size={16} />
            {profile.email}
          </strong>
          <small>
            Es {your} usuario para iniciar sesión, por eso no se puede cambiar desde aquí.
          </small>
        </div>

        {formError && (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        )}
        {saved && (
          <p className={styles.saved} role="status">
            <Icon name="checkCircle" size={16} /> Los datos se han guardado.
          </p>
        )}

        <div className={styles.actions}>
          <Button type="submit" icon="check" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </div>
      </fieldset>
    </form>
  )
}
