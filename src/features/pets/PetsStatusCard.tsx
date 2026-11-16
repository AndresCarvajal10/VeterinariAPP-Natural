import { useAppData } from '../../app/AppDataContext'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import styles from './PetsStatusCard.module.css'

interface PetsStatusCardProps {
  /** Texto cuando el cliente no tiene mascotas activas. */
  emptyText: string
}

/** Estado de carga, error o "sin mascotas" de la lista de mascotas del cliente. */
export function PetsStatusCard({ emptyText }: PetsStatusCardProps) {
  const { petsStatus, petsError, reloadPets } = useAppData()

  if (petsStatus === 'loading') {
    return (
      <Card className={styles.card} role="status">
        <p className={styles.muted}>Cargando tus mascotas…</p>
      </Card>
    )
  }

  if (petsStatus === 'error') {
    return (
      <Card className={styles.card} role="alert">
        <p className={styles.error}>{petsError}</p>
        <Button variant="secondary" onClick={() => void reloadPets()}>
          Reintentar
        </Button>
      </Card>
    )
  }

  return (
    <Card className={styles.card}>
      <span className={styles.symbol}>
        <Icon name="paw" size={24} />
      </span>
      <p className={styles.text}>{emptyText}</p>
      <ButtonLink to="/mis-mascotas?nueva=1" icon="plus">
        Añadir una mascota
      </ButtonLink>
    </Card>
  )
}
