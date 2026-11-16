import { useEffect, useState } from 'react'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { ApiError } from '../../lib/api'
import { fromApiDate, longDate } from '../../utils/date'
import { ClientForm } from './ClientForm'
import { getProfile, type Profile } from './profileApi'
import styles from './ProfilePage.module.css'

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
  const { updateUser } = useSession()

  return (
    <div className={styles.layout}>
      <Card>
        <ClientForm
          profile={profile}
          onSaved={(updated) => {
            onSaved(updated)
            // La cabecera y la sesión guardada muestran el nombre nuevo sin volver a entrar.
            updateUser({
              name: updated.nombre,
              lastName: updated.apellido,
              phone: updated.telefono,
              addres: updated.direccion,
            })
          }}
        />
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
