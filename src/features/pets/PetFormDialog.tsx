import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Select } from '../../components/ui/Select'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import type { Pet } from '../../types'
import { addPet, GENDERS, updatePet, type Breed } from './petsApi'
import styles from './PetsPage.module.css'

interface PetFormDialogProps {
  /** Dueño de la mascota (el propio tutor, o el que elige el personal). */
  clientId: number
  /** Si se pasa, se edita esa mascota; si no, se registra una nueva. */
  pet?: Pet
  breeds: Breed[]
  breedsError: string
  /** Se llama tras guardar (p. ej. para recargar la lista) y antes de cerrar. */
  onSaved: () => Promise<void> | void
  onClose: () => void
}

type Field = 'name' | 'age' | 'gender' | 'breed'
type Errors = Partial<Record<Field, string>>

const MAX_NAME = 50
const MAX_AGE = 40

export function PetFormDialog({
  clientId,
  pet,
  breeds,
  breedsError,
  onSaved,
  onClose,
}: PetFormDialogProps) {
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // Si la mascota tiene un género que no está en la lista, se ofrece igualmente.
  const genders = pet?.gender && !GENDERS.includes(pet.gender) ? [...GENDERS, pet.gender] : GENDERS

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    const ageText = String(data.get('age') ?? '').trim()
    const age = Number(ageText)
    const gender = String(data.get('gender') ?? '')
    const breedId = Number(data.get('breed'))

    const next: Errors = {}
    if (!name) next.name = 'Escribe el nombre de tu mascota.'
    else if (name.length > MAX_NAME) next.name = `Máximo ${MAX_NAME} caracteres.`
    if (!ageText || !Number.isInteger(age) || age < 0 || age > MAX_AGE)
      next.age = `Indica su edad en años, de 0 a ${MAX_AGE}.`
    if (!gender) next.gender = 'Elige una opción.'
    if (!breedId) next.breed = 'Elige su raza.'
    setErrors(next)
    setFormError('')
    if (Object.keys(next).length) return

    const input = { name, ageYears: age, gender, breedId }
    setSaving(true)
    try {
      if (pet) await updatePet(pet.id, input)
      else await addPet(clientId, input)
      await onSaved()
      onClose()
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'No pudimos guardar los cambios.')
      setSaving(false)
    }
  }

  return (
    <Dialog
      title={pet ? `Editar a ${pet.name}` : 'Añade a tu mascota'}
      description={
        pet
          ? 'Mantén sus datos al día para que el equipo veterinario la conozca bien.'
          : 'Con sus datos podrás reservarle citas y seguir sus cuidados.'
      }
      icon="paw"
      onClose={onClose}
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <TextField
          label="Nombre *"
          name="name"
          defaultValue={pet?.name}
          maxLength={MAX_NAME}
          placeholder="Luna"
          error={errors.name}
        />
        <div className={styles.formRow}>
          <TextField
            label="Edad (años) *"
            name="age"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_AGE}
            defaultValue={pet?.ageYears}
            placeholder="3"
            error={errors.age}
          />
          <div>
            <Select label="Sexo *" name="gender" defaultValue={pet?.gender ?? ''}>
              <option value="" disabled>
                Elige una opción
              </option>
              {genders.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </Select>
            {errors.gender && (
              <p className={styles.fieldError} role="alert">
                {errors.gender}
              </p>
            )}
          </div>
        </div>
        <div>
          <Select
            label="Raza *"
            name="breed"
            defaultValue={pet?.breedId ?? ''}
            disabled={breeds.length === 0}
          >
            <option value="" disabled>
              {breeds.length === 0 && !breedsError ? 'Cargando razas…' : 'Elige su raza'}
            </option>
            {breeds.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
          {(errors.breed || breedsError) && (
            <p className={styles.fieldError} role="alert">
              {errors.breed || breedsError}
            </p>
          )}
        </div>

        {formError && (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        )}

        <div className={styles.formActions}>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" icon="check" disabled={saving}>
            {saving ? 'Guardando…' : pet ? 'Guardar cambios' : 'Añadir mascota'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
