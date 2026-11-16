import { useState } from 'react'
import { useAppData } from '../../app/AppDataContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Banner } from '../../components/ui/Banner'
import { ButtonLink } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Select } from '../../components/ui/Select'
import { Tabs } from '../../components/ui/Tabs'
import { CLINIC_PHONE, TODAY } from '../../data/mock'
import { monthYear } from '../../utils/date'
import type { Appointment } from '../../types'
import { AppointmentCard } from './AppointmentCard'
import { CancelDialog } from './CancelDialog'
import styles from './AppointmentsPage.module.css'

type Tab = 'proximas' | 'anteriores' | 'canceladas'

const emptyText: Record<Tab, string> = {
  proximas: 'No tienes citas próximas.',
  anteriores: 'Todavía no hay citas anteriores.',
  canceladas: 'No tienes citas canceladas.',
}

export function AppointmentsPage() {
  // allPets: las citas pasadas pueden ser de una mascota que ya está inactiva.
  const { appointments, cancelAppointment, allPets, petById } = useAppData()
  const [tab, setTab] = useState<Tab>('proximas')
  const [petId, setPetId] = useState('todas')
  const [toCancel, setToCancel] = useState<Appointment | null>(null)

  const byPet = appointments.filter((a) => petId === 'todas' || a.petId === petId)
  const groups: Record<Tab, Appointment[]> = {
    proximas: byPet.filter((a) => a.status === 'confirmada' && a.date >= TODAY),
    anteriores: byPet.filter(
      (a) => a.status === 'anterior' || (a.status === 'confirmada' && a.date < TODAY),
    ),
    canceladas: byPet.filter((a) => a.status === 'cancelada'),
  }
  const list = [...groups[tab]].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))

  const todays = groups.proximas.find((a) => a.date === TODAY)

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
            Hoy nos vemos con {petById(todays.petId).name} a las {todays.start}. Trae su cartilla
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

      {list.length > 0 ? (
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
        Este espacio solo muestra las citas de tus mascotas. Todas las horas corresponden a Madrid.
      </p>
      <div className={styles.help}>
        <span>Si no puedes venir, modifica o cancela tu cita desde aquí.</span>
        <a href={`tel:${CLINIC_PHONE.replace(/\s/g, '')}`}>¿Necesitas ayuda? · {CLINIC_PHONE}</a>
      </div>

      {toCancel && (
        <CancelDialog
          appointment={toCancel}
          onClose={() => setToCancel(null)}
          onConfirm={() => {
            cancelAppointment(toCancel.id)
            setToCancel(null)
          }}
        />
      )}
    </>
  )
}
