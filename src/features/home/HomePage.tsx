import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Logo } from '../../components/ui/Logo'
import { clearSession, getSession } from '../../lib/session'
import styles from './HomePage.module.css'

/** Página provisional tras iniciar sesión, hasta que existan las secciones de mascotas y citas. */
export function HomePage() {
  const navigate = useNavigate()
  const user = getSession()?.user

  const logout = () => {
    clearSession()
    navigate('/acceso', { replace: true })
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Logo />
        <Button type="button" className={styles.logout} onClick={logout}>
          Cerrar sesión
        </Button>
      </header>
      <main className={styles.main}>
        <h1 className={styles.title}>Hola, {user?.name}.</h1>
        <p className={styles.text}>Has iniciado sesión en Vetalia.</p>
      </main>
    </div>
  )
}
