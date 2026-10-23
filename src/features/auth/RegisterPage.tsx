import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { Checkbox } from '../../components/ui/Checkbox'
import { Icon } from '../../components/ui/Icon'
import { TextField } from '../../components/ui/TextField'
import { isValidEmail, isValidPassword } from './validation'
import styles from './AuthForm.module.css'

type Field =
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'phone'
  | 'password'
  | 'confirmPassword'
  | 'terms'

type Errors = Partial<Record<Field, string>>

export function RegisterPage() {
  const [errors, setErrors] = useState<Errors>({})
  const navigate = useNavigate()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const get = (name: string) => String(data.get(name) ?? '').trim()
    const password = String(data.get('password') ?? '')

    const next: Errors = {}
    if (!get('firstName')) next.firstName = 'Introduce tu nombre.'
    if (!get('lastName')) next.lastName = 'Introduce tus apellidos.'
    if (!isValidEmail(get('email'))) next.email = 'Introduce un correo electrónico válido.'
    if (!get('phone')) next.phone = 'Introduce tu teléfono móvil.'
    if (!isValidPassword(password))
      next.password = 'Al menos 8 caracteres, una mayúscula y un número.'
    if (String(data.get('confirmPassword') ?? '') !== password)
      next.confirmPassword = 'Las contraseñas no coinciden.'
    if (!data.get('terms'))
      next.terms = 'Debes aceptar las condiciones de uso y la política de privacidad.'
    setErrors(next)
    // Sin endpoint de registro definido: al validar, se entra directamente al espacio del cliente.
    if (Object.keys(next).length === 0) navigate('/inicio')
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

        <Button type="submit" icon="arrowRight" block>
          Crear mi cuenta
        </Button>
        <p className={styles.note}>
          <Icon name="lock" size={14} />
          Sin coste de registro. Tus datos no se comparten con otros tutores.
        </p>
      </form>
    </AuthLayout>
  )
}
