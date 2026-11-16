import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../../app/SessionContext'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import { homeFor } from '../../lib/session'
import { changePassword } from '../profile/profileApi'
import { isValidPassword } from './validation'
import styles from './AuthForm.module.css'

type Field = 'current' | 'next' | 'confirm'
type Errors = Partial<Record<Field, string>>

/**
 * Cambio de contraseña del propio usuario. Es obligatorio cuando entró con una contraseña
 * temporal de la clínica (`cambiarPassword`); si no, se llega desde el menú.
 */
export function ChangePasswordPage() {
  const navigate = useNavigate()
  const { user, clientId, updateUser, logout } = useSession()
  const forced = user.cambiarPassword === true
  const home = homeFor(user.role)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const current = String(data.get('current') ?? '')
    const next = String(data.get('next') ?? '')
    const confirm = String(data.get('confirm') ?? '')

    const found: Errors = {}
    if (!current) found.current = 'Introduce tu contraseña actual.'
    if (!isValidPassword(next)) found.next = 'Entre 8 y 72 caracteres, con una mayúscula y un número.'
    else if (next === current) found.next = 'Debe ser distinta de la actual.'
    if (confirm !== next) found.confirm = 'Las contraseñas no coinciden.'
    setErrors(found)
    setFormError('')
    if (Object.keys(found).length) return

    setSaving(true)
    try {
      await changePassword(clientId, current, next)
      updateUser({ cambiarPassword: false })
      if (forced) {
        navigate(home, { replace: true })
      } else {
        setDone(true)
        setSaving(false)
      }
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'No pudimos cambiar la contraseña.')
      setSaving(false)
    }
  }

  return (
    <AuthLayout>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.header}>
          <p className={styles.eyebrow}>
            <Icon name="lock" size={16} /> {forced ? 'Contraseña temporal' : 'Seguridad'}
          </p>
          <h1 className={styles.title}>
            {forced ? `${user.name}, elige tu contraseña.` : 'Cambia tu contraseña.'}
          </h1>
          <p className={styles.subtitle}>
            {forced
              ? 'Entraste con una contraseña temporal de la clínica. Para seguir, cámbiala por una que solo tú conozcas.'
              : 'Por seguridad, te pedimos también la contraseña actual.'}
          </p>
        </div>

        {done ? (
          <>
            <p className={styles.success} role="status">
              <Icon name="checkCircle" size={16} /> Tu contraseña se ha cambiado.
            </p>
            <Button type="button" icon="arrowRight" block onClick={() => navigate(home)}>
              Continuar
            </Button>
          </>
        ) : (
          <>
            <div className={styles.fields}>
              <TextField
                label={forced ? 'Contraseña temporal *' : 'Contraseña actual *'}
                name="current"
                type="password"
                autoComplete="current-password"
                error={errors.current}
              />
              <TextField
                label="Nueva contraseña *"
                name="next"
                type="password"
                autoComplete="new-password"
                error={errors.next}
              />
              <TextField
                label="Repetir la nueva contraseña *"
                name="confirm"
                type="password"
                autoComplete="new-password"
                error={errors.confirm}
              />
              <p className={styles.hint}>Al menos 8 caracteres, una mayúscula y un número.</p>
            </div>

            {formError && (
              <p className={styles.formError} role="alert">
                {formError}
              </p>
            )}

            <Button type="submit" icon="check" block disabled={saving}>
              {saving ? 'Guardando…' : 'Cambiar contraseña'}
            </Button>
          </>
        )}

        <p className={styles.hint}>
          {forced ? (
            <button type="button" className={styles.textButton} onClick={logout}>
              Cerrar sesión
            </button>
          ) : (
            !done && <Link to={home}>← Volver</Link>
          )}
        </p>
      </form>
    </AuthLayout>
  )
}
