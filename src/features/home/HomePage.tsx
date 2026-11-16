import { Link } from 'react-router-dom'
import { useAppData } from '../../app/AppDataContext'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon, type IconName } from '../../components/ui/Icon'
import { LinkButton } from '../../components/ui/LinkButton'
import { PetAvatar } from '../../components/ui/PetAvatar'
import { CLINIC, CLINIC_HOURS, CLINIC_PHONE } from '../../data/mock'
import { dayAndMonth, dayNumber, monthAbbr, todayIso, weekdayLong } from '../../utils/date'
import { byDateAsc, isUpcoming, STATUS_BADGE } from '../appointments/status'
import styles from './HomePage.module.css'

interface QuickAction {
  icon: IconName
  title: string
  hint: string
  to?: string
  href?: string
}

/** "Luna", "Luna y Nube", "Luna, Nube y Coco". */
const joinNames = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`

export function HomePage() {
  const {
    appointments,
    appointmentsStatus,
    appointmentsError,
    reloadAppointments,
    unreadCount,
    pets,
    petsStatus,
    petsError,
    reloadPets,
    petById,
  } = useAppData()
  const { tutor } = useSession()
  const today = todayIso()

  const petsLine =
    petsStatus !== 'ready'
      ? ''
      : pets.length === 0
        ? ' Añade a tu mascota para empezar a cuidarla.'
        : ` ${joinNames(pets.map((p) => p.name))} ${pets.length === 1 ? 'está' : 'están'} en buenas manos.`

  const upcoming = appointments.filter((a) => isUpcoming(a, today)).sort(byDateAsc)
  const [next, ...others] = upcoming
  const following = others[0]

  const actions: QuickAction[] = [
    { icon: 'calendarPlus', title: 'Reservar una cita', hint: 'Elige el mejor momento', to: '/reservar' },
    { icon: 'edit', title: 'Modificar mi cita', hint: 'Adáptala a tus planes', to: '/mis-citas' },
    {
      icon: 'bell',
      title: 'Mis notificaciones',
      hint: `${unreadCount} novedades sin leer`,
      to: '/notificaciones',
    },
    {
      icon: 'phone',
      title: 'Contactar con mi clínica',
      hint: 'Estamos para ayudarte',
      href: `tel:${CLINIC_PHONE.replace(/\s/g, '')}`,
    },
  ]

  return (
    <>
      <PageHeader
        title={`Hola, ${tutor.firstName}. Cuidar empieza aquí.`}
        subtitle={`Hoy es ${dayAndMonth(today)}.${petsLine}`}
        action={
          <ButtonLink to="/reservar" icon="plus">
            Reservar cita
          </ButtonLink>
        }
      />

      <div className={styles.top}>
        {next ? (
          <Card tone="deep" className={styles.hero}>
            <div className={styles.heroHead}>
              <span className={styles.eyebrow}>
                Tu próxima cita · {next.date === today ? 'Hoy' : weekdayLong(next.date)}
              </span>
              <Badge tone="onDark">{STATUS_BADGE[next.status].label}</Badge>
            </div>
            <div className={styles.heroBody}>
              <PetAvatar name={petById(next.petId, next.petName).name} size={100} />
              <div>
                <h2 className={styles.heroTitle}>Un pequeño gesto, mucha protección.</h2>
                <p className={styles.heroSub}>
                  {[petById(next.petId, next.petName).name, next.reason, next.vetName].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            <div className={styles.heroMeta}>
              <span>
                <Icon name="clock" size={16} />
                <strong>
                  {dayNumber(next.date)} {monthAbbr(next.date).toLowerCase()} · {next.start}–{next.end}
                </strong>
              </span>
              <span>
                <Icon name="mapPin" size={16} />
                Madrid Centro
              </span>
            </div>
            <div className={styles.heroFoot}>
              <span>Recuerda traer su cartilla sanitaria.</span>
              <ButtonLink to="/mis-citas" variant="secondary" icon="arrowRight">
                Ver mi cita
              </ButtonLink>
            </div>
          </Card>
        ) : (
          <Card className={styles.hero}>
            {appointmentsStatus === 'loading' ? (
              <p className={styles.muted} role="status">
                Cargando tus citas…
              </p>
            ) : appointmentsStatus === 'error' ? (
              <p className={styles.muted} role="alert">
                {appointmentsError}{' '}
                <LinkButton onClick={() => void reloadAppointments()}>Reintentar</LinkButton>
              </p>
            ) : (
              <>
                <h2 className={styles.sectionTitle}>No tienes citas próximas</h2>
                <p className={styles.muted}>Reserva una cita cuando lo necesites.</p>
              </>
            )}
          </Card>
        )}

        <Card className={styles.pets}>
          <div className={styles.petsHead}>
            <h2 className={styles.sectionTitle}>Mis mascotas</h2>
            {petsStatus === 'ready' && <span className={styles.petCount}>{pets.length}</span>}
          </div>
          {petsStatus === 'loading' && <p className={styles.muted}>Cargando tus mascotas…</p>}
          {petsStatus === 'error' && (
            <p className={styles.muted} role="alert">
              {petsError} <LinkButton onClick={() => void reloadPets()}>Reintentar</LinkButton>
            </p>
          )}
          {petsStatus === 'ready' && pets.length === 0 && (
            <p className={styles.muted}>Todavía no has añadido a ninguna mascota.</p>
          )}
          {pets.length > 0 && (
            <ul className={styles.petList}>
              {pets.map((pet) => (
                <li key={pet.id} className={styles.pet}>
                  <PetAvatar name={pet.name} size={48} photoUrl={pet.photoUrl} />
                  <div>
                    <strong>{pet.name}</strong>
                    <p className={styles.muted}>
                      {pet.breed} · {pet.age}
                    </p>
                    <Link to="/mis-mascotas" className={styles.petLink}>
                      Ver su ficha →
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className={styles.petsFoot}>
            <Link to="/mis-mascotas?nueva=1" className={styles.petLink}>
              + Añadir una mascota a mi familia
            </Link>
          </div>
        </Card>
      </div>

      <h2 className={styles.sectionTitle}>¿Qué necesitas hoy?</h2>
      <div className={styles.actions}>
        {actions.map((action) => {
          const content = (
            <>
              <Icon name={action.icon} size={20} className={styles.actionIcon} />
              <span className={styles.actionText}>
                <strong>{action.title}</strong>
                <small>{action.hint}</small>
              </span>
              <Icon name="chevronRight" size={16} className={styles.actionChevron} />
            </>
          )
          return action.to ? (
            <Link key={action.title} to={action.to} className={styles.action}>
              {content}
            </Link>
          ) : (
            <a key={action.title} href={action.href} className={styles.action}>
              {content}
            </a>
          )
        })}
      </div>

      <div className={styles.bottom}>
        <Card>
          <div className={styles.calendarHead}>
            <h2 className={styles.sectionTitle}>También en tu calendario</h2>
            <Link to="/mis-citas">Ver mis citas →</Link>
          </div>
          {following ? (
            <div className={styles.calendarItem}>
              <span className={styles.dateTile}>
                <small>{monthAbbr(following.date)}</small>
                <strong>{dayNumber(following.date)}</strong>
              </span>
              <div className={styles.calendarText}>
                <strong>
                  {petById(following.petId, following.petName).name} · {following.reason}
                </strong>
                <p className={styles.muted}>
                  {[weekdayLong(following.date), following.start, following.vetName]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <Badge tone={STATUS_BADGE[following.status].tone}>
                {STATUS_BADGE[following.status].label}
              </Badge>
            </div>
          ) : (
            <p className={styles.muted}>No tienes más citas en tu calendario.</p>
          )}
        </Card>

        <Card tone="sand" className={styles.help}>
          <h2 className={styles.helpTitle}>
            <Icon name="heartPulse" size={18} /> Cerca de ti, también desde casa
          </h2>
          <p className={styles.muted}>
            ¿Tienes dudas antes de venir? Llámanos al {CLINIC_PHONE}. {CLINIC_HOURS}.
          </p>
          <LinkButton>Ver información de mi clínica ↗</LinkButton>
          <span className={styles.srOnly}>{CLINIC}</span>
        </Card>
      </div>
    </>
  )
}
