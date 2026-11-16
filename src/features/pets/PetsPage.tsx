import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAppData } from '../../app/AppDataContext'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Dialog } from '../../components/ui/Dialog'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { Toggle } from '../../components/ui/Toggle'
import { ApiError } from '../../lib/api'
import type { Pet } from '../../types'
import { listBreeds, setPetActive, type Breed } from './petsApi'
import { PetFormDialog } from './PetFormDialog'
import { PetsStatusCard } from './PetsStatusCard'
import styles from './PetsPage.module.css'

/** Mascota que se está editando (`pet`) o registrando (sin `pet`). */
type FormState = { pet?: Pet } | null

export function PetsPage() {
  const { clientId } = useSession()
  const { allPets, pets, petsStatus, reloadPets } = useAppData()
  const [searchParams, setSearchParams] = useSearchParams()
  const [form, setForm] = useState<FormState>(() =>
    searchParams.get('nueva') === '1' ? {} : null,
  )
  const [toDeactivate, setToDeactivate] = useState<Pet | null>(null)
  const [showInactive, setShowInactive] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [breeds, setBreeds] = useState<Breed[]>([])
  const [breedsError, setBreedsError] = useState('')

  useEffect(() => {
    listBreeds(clientId)
      .then(setBreeds)
      .catch((error: unknown) =>
        setBreedsError(
          error instanceof ApiError ? error.message : 'No pudimos cargar la lista de razas.',
        ),
      )
  }, [clientId])

  const inactiveCount = allPets.length - pets.length
  const visible = showInactive ? allPets : pets

  const closeForm = () => {
    setForm(null)
    // Quita ?nueva=1 para que la ventana no se vuelva a abrir al recargar.
    if (searchParams.has('nueva')) setSearchParams({}, { replace: true })
  }

  const changeStatus = async (pet: Pet, active: boolean) => {
    setBusyId(pet.id)
    setActionError('')
    try {
      await setPetActive(pet.id, active)
      await reloadPets()
      setToDeactivate(null)
    } catch (error) {
      setActionError(
        error instanceof ApiError ? error.message : 'No pudimos actualizar la mascota.',
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Mis mascotas"
        subtitle="Tu familia, en un solo lugar."
        action={
          <Button icon="plus" onClick={() => setForm({})}>
            Añadir mascota
          </Button>
        }
      />

      {actionError && !toDeactivate && (
        <p className={styles.formError} role="alert">
          {actionError}
        </p>
      )}

      {petsStatus === 'ready' && inactiveCount > 0 && (
        <div className={styles.toolbar}>
          <Toggle
            label={`Mostrar mascotas inactivas (${inactiveCount})`}
            checked={showInactive}
            onChange={setShowInactive}
          />
        </div>
      )}

      {petsStatus !== 'ready' || visible.length === 0 ? (
        <PetsStatusCard
          emptyText={
            inactiveCount > 0
              ? 'No tienes mascotas activas. Puedes verlas con el interruptor de arriba y volver a activarlas.'
              : 'Todavía no has añadido a ninguna mascota. Empieza por la primera.'
          }
        />
      ) : (
        <ul className={styles.grid}>
          {visible.map((pet) => {
            const inactive = pet.active === false
            return (
              <li key={pet.id}>
                <Card className={`${styles.card} ${inactive ? styles.inactive : ''}`}>
                  <div className={styles.cardHead}>
                    <PetAvatar name={pet.name} size={56} photoUrl={pet.photoUrl} />
                    <div className={styles.cardText}>
                      <strong>{pet.name}</strong>
                      <span>{[pet.breed, pet.age, pet.gender].filter(Boolean).join(' · ')}</span>
                    </div>
                    {inactive && <Badge tone="neutral">Inactiva</Badge>}
                  </div>
                  <div className={styles.cardActions}>
                    <ButtonLink to={`/mis-mascotas/${pet.id}`} variant="secondary" icon="heartPulse">
                      Ver su ficha
                    </ButtonLink>
                    {inactive ? (
                      <Button
                        variant="secondary"
                        disabled={busyId === pet.id}
                        onClick={() => void changeStatus(pet, true)}
                      >
                        {busyId === pet.id ? 'Activando…' : 'Volver a activar'}
                      </Button>
                    ) : (
                      <>
                        <Button variant="secondary" icon="edit" onClick={() => setForm({ pet })}>
                          Editar
                        </Button>
                        <Button variant="dangerText" onClick={() => setToDeactivate(pet)}>
                          Inactivar
                        </Button>
                      </>
                    )}
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      {form && (
        <PetFormDialog
          clientId={clientId}
          pet={form.pet}
          onSaved={reloadPets}
          breeds={breeds}
          breedsError={breedsError}
          onClose={closeForm}
        />
      )}

      {toDeactivate && (
        <Dialog
          title={`¿Inactivar a ${toDeactivate.name}?`}
          description={`No podrás reservarle citas, pero conservaremos todo su historial. Puedes volver a activar a ${toDeactivate.name} cuando quieras.`}
          icon="paw"
          tone="danger"
          onClose={() => {
            setToDeactivate(null)
            setActionError('')
          }}
        >
          {actionError && (
            <p className={styles.formError} role="alert">
              {actionError}
            </p>
          )}
          <div className={styles.formActions}>
            <Button
              variant="secondary"
              onClick={() => {
                setToDeactivate(null)
                setActionError('')
              }}
            >
              Mantener activa
            </Button>
            <Button
              variant="danger"
              disabled={busyId === toDeactivate.id}
              onClick={() => void changeStatus(toDeactivate, false)}
            >
              {busyId === toDeactivate.id ? 'Inactivando…' : 'Sí, inactivar'}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  )
}
