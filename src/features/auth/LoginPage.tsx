import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { Icon } from '../../components/ui/Icon'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import { login } from './authApi'
import styles from './AuthForm.module.css'

interface Errors {
  email?: string
  password?: string
}

export function LoginPage() {
  const navigate = useNavigate()
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')

    const next: Errors = {}
    // Se acepta también un username sin @ (cuentas de personal creadas por el administrador).
    if (!email) next.email = 'Introduce tu correo electrónico o usuario.'
    if (!password) next.password = 'Introduce tu contraseña.'
    setErrors(next)
    setFormError('')
    if (Object.keys(next).length) return

    setSubmitting(true)
    try {
      await login(email, password, data.get('remember') !== null)
      navigate('/inicio', { replace: true })
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'No se pudo iniciar sesión.')
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      topPrompt="¿Aún no eres parte de Vetalia?"
      topLink={{ to: '/registro', label: 'Crea tu cuenta' }}
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.header}>
          <p className={styles.eyebrow}>
            <Icon name="paw" size={20} /> Portal de tutores
          </p>
          <h1 className={styles.title}>Qué bueno verte de nuevo.</h1>
          <p className={styles.subtitle}>Entra y cuida de los tuyos, estés donde estés.</p>
        </div>

        <div className={styles.fields}>
          <TextField
            label="Correo electrónico"
            name="email"
            type="text"
            inputMode="email"
            icon="mail"
            autoComplete="username"
            placeholder="tucorreo@email.com"
            error={errors.email}
          />
          <TextField
            label="Contraseña"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Tu contraseña"
            error={errors.password}
          />
          <div className={styles.rowBetween}>
            <Checkbox name="remember">Recordarme</Checkbox>
            <Link to="/acceso">¿Olvidaste tu contraseña?</Link>
          </div>
        </div>

        {formError && (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        )}

        <Button type="submit" icon="arrowRight" block disabled={submitting}>
          {submitting ? 'Entrando…' : 'inicia sesión'}
        </Button>
        <p className={styles.hint}>Un espacio exclusivo para ti y tus mascotas.</p>

        <div className={styles.trust}>
          <Icon name="shield" size={18} />
          <div>
            <strong>Tus datos, siempre protegidos</strong>
            <span>Solo tú puedes gestionar tus mascotas y sus citas.</span>
          </div>
        </div>
      </form>
    </AuthLayout>
  )
}
