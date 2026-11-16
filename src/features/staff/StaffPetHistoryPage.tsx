import { useParams } from 'react-router-dom'
import { PetHistoryView } from '../history/PetHistoryPage'

/** Ruta del personal: /personal/mascotas/:id — historia clínica de cualquier mascota (RF-10). */
export function StaffPetHistoryPage() {
  const { id = '' } = useParams()
  return <PetHistoryView key={id} petId={id} variant="staff" />
}
