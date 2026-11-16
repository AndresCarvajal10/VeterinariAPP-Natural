import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Dialog } from '../../components/ui/Dialog'
import { Icon } from '../../components/ui/Icon'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { ApiError } from '../../lib/api'
import type { Pet } from '../../types'
import { fromApiDate, longDate } from '../../utils/date'
import { listBreeds, listPets, setPetActive, type Breed } from '../pets/petsApi'
import { PetFormDialog } from '../pets/PetFormDialog'
import { ClientForm } from '../profile/ClientForm'
import { getProfile, type Profile } from '../profile/profileApi'
import {
  clientName,
  resetClientPassword,
  setClientActive,
  type TempPasswordResult,
} from './clientsApi'
import { CredentialsDialog } from './CredentialsDialog'
import styles from './ClientDetailPage.module.css'

const errorText = (error: unknown, fallback: string) =>
  error instanceof ApiError ? error.message : fallback

/** Ficha de un tutor para el personal: datos de contacto, estado y mascotas. */
export function ClientDetailPage() {
  const { id = '' } = useParams()
  const clientId = Number(id)
  const { user, clientId: staffId } = useSession()
  const isAdmin = user.role === 'ADMIN'

  const [client, setClient] = useState<Profile | null>(null)
  const [loadError, setLoadError] = useState('')
  const [pets, setPets] = useState<Pet[] | null>(null)
  const [petsError, setPetsError] = useState('')
  const [breeds, setBreeds] = useState<Breed[]>([])
  const [breedsError, setBreedsError] = useState('')
  const [petForm, setPetForm] = useState<{ pet?: Pet } | null>(null)
  const [confirmStatus, setConfirmStatus] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetResult, setResetResult] = useState<TempPasswordResult | null>(null)

  useEffect(() => {
    let active = true
    getProfile(clientId)
      .then((c) => active && setClient(c))
      .catch((error: unknown) => active && setLoadError(errorText(error, 'No pudimos cargar el tutor.')))
    return () => {
      active = false
    }
  }, [clientId])

  const reloadPets = useCallback(async () => {
    try {
      setPets(await listPets(clientId))
      setPetsError('')
    } catch (error) {
      setPetsError(errorText(error, 'No pudimos cargar sus mascotas.'))
    }
  }, [clientId])

  useEffect(() => {
    let active = true
    listPets(clientId)
      .then((list) => active && setPets(list))
      .catch((error: unknown) => active && setPetsError(errorText(error, 'No pudimos cargar sus mascotas.')))
    return () => {
      active = false
    }
  }, [clientId])

  useEffect(() => {
    listBreeds(staffId)
      .then(setBreeds)
      .catch((error: unknown) => setBreedsError(errorText(error, 'No pudimos cargar las razas.')))
  }, [staffId])

  const toggleClient = async () => {
    if (!client) return
    setBusy(true)
    setActionError('')
    try {
      setClient(await setClientActive(client.clienteId, client.activo === false))
      setConfirmStatus(false)
    } catch (error) {
      setActionError(errorText(error, 'No pudimos cambiar el estado del tutor.'))
    } finally {
      setBusy(false)
    }
  }

  const resetPassword = async () => {
    if (!client) return
    setBusy(true)
    setActionError('')
    try {
      setResetResult(await resetClientPassword(client.clienteId))
      setConfirmReset(false)
    } catch (error) {
      setActionError(errorText(error, 'No pudimos restablecer la contraseña.'))
      setConfirmReset(false)
    } finally {
      setBusy(false)
    }
  }

  const togglePet = async (pet: Pet) => {
    setActionError('')
    try {
      await setPetActive(pet.id, pet.active === false)
      await reloadPets()
    } catch (error) {
      setActionError(errorText(error, 'No pudimos cambiar el estado de la mascota.'))
    }
  }

  const header = (title: string) => (
    <PageHeader
      breadcrumb={[{ label: 'Tutores', to: '/personal/tutores' }, { label: title }]}
      title={title}
      subtitle="Datos de contacto, estado y mascotas del tutor."
      action={
        client && client.activo !== false ? (
          <ButtonLink to={`/personal/citas/nueva?tutor=${client.clienteId}`} icon="plus">
            Nueva cita
          </ButtonLink>
        ) : undefined
      }
    />
  )

  if (loadError) {
    return (
      <>
        {header('Ficha del tutor')}
        <Card className={styles.status} role="alert">
          {loadError}
        </Card>
      </>
    )
  }
  if (!client) {
    return (
      <>
        {header('Ficha del tutor')}
        <Card className={styles.status} role="status">
          Cargando…
        </Card>
      </>
    )
  }

  const inactive = client.activo === false

  return (
    <>
      {header(clientName(client))}

      {actionError && (
        <p className={styles.error} role="alert">
          {actionError}
        </p>
      )}

      <div className={styles.layout}>
        <div className={styles.main}>
          <Card className={styles.section}>
            <h2 className={styles.heading}>Datos de contacto</h2>
            <ClientForm key={client.clienteId} profile={client} onSaved={setClient} staff />
          </Card>

          <Card className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.heading}>Mascotas</h2>
              <Button
                type="button"
                variant="secondary"
                icon="plus"
                disabled={inactive}
                onClick={() => setPetForm({})}
              >
                Añadir mascota
              </Button>
            </div>
            {petsError && <p className={styles.fieldError}>{petsError}</p>}
            {pets === null && !petsError && <p className={styles.muted}>Cargando sus mascotas…</p>}
            {pets?.length === 0 && <p className={styles.muted}>Este tutor no tiene mascotas.</p>}
            {pets && pets.length > 0 && (
              <ul className={styles.pets}>
                {pets.map((p) => (
                  <li key={p.id} className={styles.pet}>
                    <PetAvatar name={p.name} size={40} />
                    <div className={styles.petText}>
                      <strong>{p.name}</strong>
                      <small>{[p.breed, p.age, p.gender].filter(Boolean).join(' · ')}</small>
                    </div>
                    {p.active === false && <Badge tone="neutral">Inactiva</Badge>}
                    <div className={styles.petActions}>
                      <ButtonLink to={`/personal/mascotas/${p.id}`} variant="secondary" icon="heartPulse">
                        Historia
                      </ButtonLink>
                      {p.active !== false && (
                        <Button variant="secondary" icon="edit" onClick={() => setPetForm({ pet: p })}>
                          Editar
                        </Button>
                      )}
                      <Button
                        variant={p.active === false ? 'secondary' : 'dangerText'}
                        onClick={() => void togglePet(p)}
                      >
                        {p.active === false ? 'Reactivar' : 'Inactivar'}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className={styles.side}>
          <Card className={styles.section}>
            <h2 className={styles.heading}>Estado</h2>
            <p>
              {inactive ? <Badge tone="neutral">Inactivo</Badge> : <Badge tone="success">Activo</Badge>}
            </p>
            <p className={styles.muted}>
              {inactive
                ? 'No puede iniciar sesión ni se le pueden agendar citas. Sus registros se conservan.'
                : 'Puede iniciar sesión y reservar citas para sus mascotas.'}
            </p>
            {client.fechaRegistro && (
              <p className={styles.muted}>
                Tutor desde el {longDate(fromApiDate(client.fechaRegistro))}.
              </p>
            )}
            {isAdmin ? (
              <Button
                variant={inactive ? 'secondary' : 'dangerText'}
                onClick={() => setConfirmStatus(true)}
              >
                {inactive ? 'Reactivar tutor' : 'Inactivar tutor'}
              </Button>
            ) : (
              <p className={styles.muted}>Solo la administración puede activar o inactivar tutores.</p>
            )}
          </Card>
          <Card tone="sand" className={styles.section}>
            <Icon name="mail" size={18} />
            <p className={styles.muted}>
              Usuario de acceso: <strong>{client.username}</strong>
            </p>
            <p className={styles.muted}>
              Si olvidó su contraseña, puedes darle una temporal nueva.
            </p>
            <Button variant="secondary" icon="lock" onClick={() => setConfirmReset(true)}>
              Restablecer contraseña
            </Button>
          </Card>
        </aside>
      </div>

      {petForm && (
        <PetFormDialog
          clientId={client.clienteId}
          pet={petForm.pet}
          breeds={breeds}
          breedsError={breedsError}
          onSaved={reloadPets}
          onClose={() => setPetForm(null)}
        />
      )}

      {confirmReset && (
        <Dialog
          title={`¿Restablecer la contraseña de ${clientName(client)}?`}
          description="Su contraseña actual dejará de funcionar. Se generará una temporal que tendrás que entregarle; al entrar, tendrá que cambiarla."
          icon="lock"
          onClose={() => setConfirmReset(false)}
        >
          <div className={styles.dialogActions}>
            <Button variant="secondary" onClick={() => setConfirmReset(false)}>
              Cancelar
            </Button>
            <Button disabled={busy} onClick={() => void resetPassword()}>
              {busy ? 'Generando…' : 'Sí, restablecer'}
            </Button>
          </div>
        </Dialog>
      )}

      {resetResult && (
        <CredentialsDialog
          title="Contraseña restablecida"
          description={`Entrega estos datos a ${clientName(resetResult.client)}. Al iniciar sesión tendrá que elegir su propia contraseña.`}
          username={resetResult.client.username}
          password={resetResult.tempPassword}
          onClose={() => setResetResult(null)}
        />
      )}

      {confirmStatus && (
        <Dialog
          title={inactive ? `¿Reactivar a ${clientName(client)}?` : `¿Inactivar a ${clientName(client)}?`}
          description={
            inactive
              ? 'Podrá volver a iniciar sesión y reservar citas.'
              : 'No podrá iniciar sesión ni se le podrán agendar citas. Sus mascotas y su historial se conservan.'
          }
          icon="mail"
          tone={inactive ? 'default' : 'danger'}
          onClose={() => setConfirmStatus(false)}
        >
          <div className={styles.dialogActions}>
            <Button variant="secondary" onClick={() => setConfirmStatus(false)}>
              Cancelar
            </Button>
            <Button
              variant={inactive ? 'primary' : 'danger'}
              disabled={busy}
              onClick={() => void toggleClient()}
            >
              {busy ? 'Guardando…' : inactive ? 'Sí, reactivar' : 'Sí, inactivar'}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  )
}
