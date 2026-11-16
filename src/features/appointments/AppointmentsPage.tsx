import { useState } from 'react'
import { useAppData } from '../../app/AppDataContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Banner } from '../../components/ui/Banner'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Select } from '../../components/ui/Select'
import { Tabs } from '../../components/ui/Tabs'
import { CLINIC_PHONE } from '../../data/mock'
import { monthYear, todayIso } from '../../utils/date'
import type { Appointment } from '../../types'
import { AppointmentCard } from './AppointmentCard'
import { CancelDialog } from './CancelDialog'
import { byDateAsc, isPending, isUpcoming } from './status'
import styles from './AppointmentsPage.module.css'

type Tab = 'proximas' | 'anteriores' | 'canceladas'

const emptyText: Record<Tab, string> = {
  proximas: 'No tienes citas próximas.',
  anteriores: 'Todavía no hay citas anteriores.',
  canceladas: 'No tienes citas canceladas.',
}

export function AppointmentsPage() {
  // allPets: las citas pasadas pueden ser de una mascota que ya está inactiva.
  const {
    appointments,
    appointmentsStatus,
    appointmentsError,
    reloadAppointments,
    allPets,
    petById,
  } = useAppData()
  const [tab, setTab] = useState<Tab>('proximas')
  const [petId, setPetId] = useState('todas')
  const [toCancel, setToCancel] = useState<Appointment | null>(null)
  const today = todayIso()

  const byPet = appointments.filter((a) => petId === 'todas' || a.petId === petId)
  const groups: Record<Tab, Appointment[]> = {
    proximas: byPet.filter((a) => isUpcoming(a, today)).sort(byDateAsc),
    // Atendidas, no asistió y las pendientes que ya pasaron; de la más reciente a la más antigua.
    anteriores: byPet
      .filter((a) => a.status !== 'cancelada' && !isUpcoming(a, today))
      .sort((a, b) => byDateAsc(b, a)),
    canceladas: byPet.filter((a) => a.status === 'cancelada').sort((a, b) => byDateAsc(b, a)),
  }
  const list = groups[tab]
  const todays = groups.proximas.find((a) => a.date === today && isPending(a))

  return (
    <>
      <PageHeader
        title="Mis citas"
        subtitle="Sus próximos cuidados, organizados a tu ritmo."
        action={
          <ButtonLink to="/reservar" icon="plus">
            Reservar cita
          </ButtonLink>
        }
      />

      {todays && (
        <div className={styles.banner}>
          <Banner icon="heartPulse">
            Hoy nos vemos con {petById(todays.petId, todays.petName).name} a las {todays.start}. Trae su cartilla
            sanitaria y llega unos 10 minutos antes.
          </Banner>
        </div>
      )}

      <div className={styles.toolbar}>
        <Tabs
          label="Estado de las citas"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'proximas', label: `Próximas (${groups.proximas.length})` },
            { id: 'anteriores', label: 'Anteriores' },
            { id: 'canceladas', label: 'Canceladas' },
          ]}
        />
        <Select
          aria-label="Filtrar por mascota"
          className={styles.petFilter}
          value={petId}
          onChange={(e) => setPetId(e.target.value)}
        >
          <option value="todas">Todas mis mascotas</option>
          {allPets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </div>

      {appointmentsStatus === 'loading' ? (
        <p className={styles.empty} role="status">
          Cargando tus citas…
        </p>
      ) : appointmentsStatus === 'error' ? (
        <div className={styles.empty} role="alert">
          <p>{appointmentsError}</p>
          <Button variant="secondary" onClick={() => void reloadAppointments()}>
            Reintentar
          </Button>
        </div>
      ) : list.length > 0 ? (
        <>
          <p className={styles.group}>
            {monthYear(list[0].date).replace(' de ', ' DE ').toUpperCase()} · {list.length}{' '}
            {list.length === 1 ? 'CITA' : 'CITAS'}
          </p>
          <div className={styles.list}>
            {list.map((a) => (
              <AppointmentCard key={a.id} appointment={a} onCancel={setToCancel} />
            ))}
          </div>
        </>
      ) : (
        <p className={styles.empty}>{emptyText[tab]}</p>
      )}

      <p className={styles.privacy}>
        <Icon name="lock" size={14} />
        Este espacio solo muestra las citas de tus mascotas. Las horas están en tu hora local.
      </p>
      <div className={styles.help}>
        <span>Si no puedes venir, modifica o cancela tu cita desde aquí.</span>
        <a href={`tel:${CLINIC_PHONE.replace(/\s/g, '')}`}>¿Necesitas ayuda? · {CLINIC_PHONE}</a>
      </div>

      {toCancel && <CancelDialog appointment={toCancel} onClose={() => setToCancel(null)} />}
    </>
  )
}
