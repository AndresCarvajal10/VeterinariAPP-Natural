import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { Icon } from '../../components/ui/Icon'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import { login, register } from './authApi'
import { isValidEmail, isValidPassword, MAX_EMAIL_LENGTH } from './validation'
import styles from './AuthForm.module.css'

type Field =
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'phone'
  | 'address'
  | 'password'
  | 'confirmPassword'
  | 'terms'

type Errors = Partial<Record<Field, string>>

export function RegisterPage() {
  const navigate = useNavigate()
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const get = (name: string) => String(data.get(name) ?? '').trim()
    const password = String(data.get('password') ?? '')
    // Se guarda en minúsculas: es también el username y el backend lo compara de forma exacta.
    const email = get('email').toLowerCase()

    const next: Errors = {}
    if (!get('firstName')) next.firstName = 'Introduce tu nombre.'
    if (!get('lastName')) next.lastName = 'Introduce tus apellidos.'
    if (!isValidEmail(email)) next.email = 'Introduce un correo electrónico válido.'
    else if (email.length > MAX_EMAIL_LENGTH)
      next.email = `El correo no puede superar los ${MAX_EMAIL_LENGTH} caracteres.`
    if (!get('phone')) next.phone = 'Introduce tu teléfono móvil.'
    if (!get('address')) next.address = 'Introduce tu dirección.'
    if (!isValidPassword(password))
      next.password = 'Entre 8 y 72 caracteres, con una mayúscula y un número.'
    if (String(data.get('confirmPassword') ?? '') !== password)
      next.confirmPassword = 'Las contraseñas no coinciden.'
    if (!data.get('terms'))
      next.terms = 'Debes aceptar las condiciones de uso y la política de privacidad.'
    setErrors(next)
    setFormError('')
    if (Object.keys(next).length) return

    setSubmitting(true)
    try {
      // El correo hace de username: así el tutor inicia sesión con su correo.
      await register({
        nombre: get('firstName'),
        apellido: get('lastName'),
        direccion: get('address'),
        telefono: get('phone'),
        email,
        username: email,
        password,
      })
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'No se pudo crear la cuenta.')
      setSubmitting(false)
      return
    }

    try {
      await login(email, password, false)
      navigate('/inicio', { replace: true })
    } catch {
      // La cuenta ya existe: si el inicio automático falla, que entre desde el acceso.
      navigate('/acceso', { replace: true })
    }
  }

  return (
    <AuthLayout
      topPrompt="¿Ya tienes cuenta?"
      topLink={{ to: '/acceso', label: 'Inicia sesión' }}
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.header}>
          <p className={styles.eyebrow}>Tu familia tiene un nuevo espacio</p>
          <h1 className={styles.title}>Empieza a cuidar con Vetalia.</h1>
          <p className={styles.subtitle}>
            Crea tu cuenta de tutor. Añadirás a tus mascotas al entrar.
          </p>
        </div>

        <div className={styles.fields}>
          <div className={styles.row}>
            <TextField
              label="Nombre *"
              name="firstName"
              autoComplete="given-name"
              placeholder="Laura"
              error={errors.firstName}
            />
            <TextField
              label="Apellidos *"
              name="lastName"
              autoComplete="family-name"
              placeholder="Sánchez"
              error={errors.lastName}
            />
          </div>
          <TextField
            label="Correo electrónico *"
            name="email"
            type="email"
            icon="mail"
            autoComplete="email"
            placeholder="tucorreo@email.com"
            error={errors.email}
          />
          <TextField
            label="Teléfono móvil *"
            name="phone"
            type="tel"
            icon="phone"
            autoComplete="tel"
            placeholder="+34 612 345 678"
            error={errors.phone}
          />
          <TextField
            label="Dirección *"
            name="address"
            autoComplete="street-address"
            placeholder="Calle Mayor 12, Madrid"
            error={errors.address}
          />
          <div className={styles.row}>
            <TextField
              label="Contraseña *"
              name="password"
              type="password"
              autoComplete="new-password"
              error={errors.password}
            />
            <TextField
              label="Repetir contraseña *"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              error={errors.confirmPassword}
            />
          </div>
          <p className={styles.hint}>Al menos 8 caracteres, una mayúscula y un número.</p>

          <div className={styles.checks}>
            <Checkbox name="terms" error={errors.terms}>
              Acepto las condiciones de uso y la política de privacidad. *
            </Checkbox>
            <Checkbox name="reminders">
              Quiero recibir recordatorios de las citas de mis mascotas.
            </Checkbox>
          </div>
        </div>

        {formError && (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        )}

        <Button type="submit" icon="arrowRight" block disabled={submitting}>
          {submitting ? 'Creando tu cuenta…' : 'Crear mi cuenta'}
        </Button>
        <p className={styles.note}>
          <Icon name="lock" size={14} />
          Sin coste de registro. Tus datos no se comparten con otros tutores.
        </p>
      </form>
    </AuthLayout>
  )
}
