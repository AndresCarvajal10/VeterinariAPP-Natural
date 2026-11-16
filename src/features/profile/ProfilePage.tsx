import { useEffect, useState, type FormEvent } from 'react'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import { fromApiDate, longDate } from '../../utils/date'
import { getProfile, updateProfile, type Profile } from './profileApi'
import styles from './ProfilePage.module.css'

type Field = 'nombre' | 'apellido' | 'telefono' | 'direccion'
type Errors = Partial<Record<Field, string>>

const MAX_LENGTH = 100

export function ProfilePage() {
  const { clientId } = useSession()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getProfile(clientId)
      .then((p) => active && setProfile(p))
      .catch(
        (error: unknown) =>
          active &&
          setLoadError(error instanceof ApiError ? error.message : 'No pudimos cargar tus datos.'),
      )
    return () => {
      active = false
    }
  }, [clientId, attempt])

  return (
    <>
      <PageHeader title="Mi perfil" subtitle="Tus datos de contacto, para que la clínica pueda localizarte." />
      {profile ? (
        <ProfileForm key={profile.clienteId} profile={profile} onSaved={setProfile} />
      ) : loadError ? (
        <Card className={styles.status} role="alert">
          <p className={styles.error}>{loadError}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setLoadError('')
              setAttempt((n) => n + 1)
            }}
          >
            Reintentar
          </Button>
        </Card>
      ) : (
        <Card className={styles.status} role="status">
          <p className={styles.muted}>Cargando tus datos…</p>
        </Card>
      )}
    </>
  )
}

function ProfileForm({ profile, onSaved }: { profile: Profile; onSaved: (p: Profile) => void }) {
  const { clientId, updateUser } = useSession()
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const get = (name: Field) => String(data.get(name) ?? '').trim()

    const next: Errors = {}
    if (!get('nombre')) next.nombre = 'Introduce tu nombre.'
    if (!get('apellido')) next.apellido = 'Introduce tus apellidos.'
    if (!get('telefono')) next.telefono = 'Introduce tu teléfono.'
    if (!get('direccion')) next.direccion = 'Introduce tu dirección.'
    setErrors(next)
    setFormError('')
    setSaved(false)
    if (Object.keys(next).length) return

    setSaving(true)
    try {
      // El correo no se edita: es el usuario con el que se inicia sesión y el backend no lo
      // actualiza al cambiar el email. Se envía el mismo.
      const updated = await updateProfile(clientId, {
        nombre: get('nombre'),
        apellido: get('apellido'),
        telefono: get('telefono'),
        direccion: get('direccion'),
        email: profile.email,
      })
      onSaved(updated)
      updateUser({
        name: updated.nombre,
        lastName: updated.apellido,
        phone: updated.telefono,
        addres: updated.direccion,
      })
      setSaved(true)
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'No pudimos guardar tus datos.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.layout}>
      <Card>
        <form className={styles.form} onSubmit={handleSubmit} noValidate onChange={() => setSaved(false)}>
          <div className={styles.row}>
            <TextField
              label="Nombre *"
              name="nombre"
              autoComplete="given-name"
              defaultValue={profile.nombre}
              maxLength={MAX_LENGTH}
              error={errors.nombre}
            />
            <TextField
              label="Apellidos *"
              name="apellido"
              autoComplete="family-name"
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
            autoComplete="tel"
            defaultValue={profile.telefono}
            maxLength={MAX_LENGTH}
            error={errors.telefono}
          />
          <TextField
            label="Dirección *"
            name="direccion"
            autoComplete="street-address"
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
            <small>Es tu usuario para iniciar sesión, por eso no se puede cambiar desde aquí.</small>
          </div>

          {formError && (
            <p className={styles.formError} role="alert">
              {formError}
            </p>
          )}
          {saved && (
            <p className={styles.saved} role="status">
              <Icon name="checkCircle" size={16} /> Tus datos se han guardado.
            </p>
          )}

          <div className={styles.actions}>
            <Button type="submit" icon="check" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </div>
        </form>
      </Card>

      <aside className={styles.side}>
        <Card tone="sand" className={styles.info}>
          <Icon name="shield" size={20} />
          <strong>Tus datos, protegidos</strong>
          <p className={styles.muted}>
            Solo tú y el equipo de la clínica podéis ver estos datos. Los usamos para contactarte
            sobre las citas de tus mascotas.
          </p>
          {profile.fechaRegistro && (
            <p className={styles.muted}>
              Tutor en Vetalia desde el {longDate(fromApiDate(profile.fechaRegistro))}.
            </p>
          )}
        </Card>
      </aside>
    </div>
  )
}
