import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Select } from '../../components/ui/Select'
import { ApiError } from '../../lib/api'
import type { Vet } from '../../types'
import { addDays, longDate, shortDate, todayIso } from '../../utils/date'
import { listVets } from '../appointments/appointmentsApi'
import {
  appointmentsByStatus,
  attendedPets,
  attentionsByVet,
  downloadCsv,
  MAX_REPORT_DAYS,
  type AttendedPet,
  type Report,
  type StatusCount,
  type VetAttentions,
} from './reportsApi'
import styles from './ReportsPage.module.css'

type Preset = 'mes' | 'mes-anterior' | '30-dias' | 'anio' | 'personalizado'

const monthStart = (iso: string) => `${iso.slice(0, 8)}01`
const monthEnd = (iso: string) => addDays(monthStart(addDays(monthStart(iso), 32)), -1)

function presetRange(preset: Exclude<Preset, 'personalizado'>, today: string) {
  switch (preset) {
    case 'mes':
      return { from: monthStart(today), to: monthEnd(today) }
    case 'mes-anterior': {
      const prev = addDays(monthStart(today), -1)
      return { from: monthStart(prev), to: prev }
    }
    case '30-dias':
      return { from: addDays(today, -29), to: today }
    case 'anio':
      return { from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` }
  }
}

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1

interface Reports {
  status: Report<StatusCount>
  vets: Report<VetAttentions>
  pets: Report<AttendedPet>
}

/** Reportes (RF-12): citas por estado, atenciones por veterinario y mascotas atendidas. */
export function ReportsPage() {
  const { user, clientId } = useSession()
  const isAdmin = user.role === 'ADMIN'
  const today = todayIso()

  const [preset, setPreset] = useState<Preset>('mes')
  const [range, setRange] = useState(() => presetRange('mes', today))
  const [vetId, setVetId] = useState('')
  const [vets, setVets] = useState<Vet[]>([])
  const [reports, setReports] = useState<Reports | null>(null)
  const [error, setError] = useState('')

  const rangeError =
    !range.from || !range.to
      ? 'Elige las dos fechas.'
      : range.to < range.from
        ? 'La fecha final no puede ser anterior a la inicial.'
        : daysBetween(range.from, range.to) > MAX_REPORT_DAYS
          ? `El período puede ser de ${MAX_REPORT_DAYS} días como máximo.`
          : ''

  useEffect(() => {
    if (!isAdmin) return
    listVets(clientId)
      .then(setVets)
      .catch(() => setVets([]))
  }, [isAdmin, clientId])

  useEffect(() => {
    if (rangeError) return
    let active = true
    const q = { from: range.from, to: range.to, vetId: vetId || undefined }
    Promise.all([appointmentsByStatus(q), attentionsByVet(q), attendedPets(q)])
      .then(([status, vetsReport, pets]) => {
        if (!active) return
        setReports({ status, vets: vetsReport, pets })
        setError('')
      })
      .catch(
        (err: unknown) =>
          active &&
          setError(err instanceof ApiError ? err.message : 'No pudimos generar los reportes.'),
      )
    return () => {
      active = false
    }
  }, [range.from, range.to, vetId, rangeError])

  const choosePreset = (value: Preset) => {
    setPreset(value)
    if (value !== 'personalizado') setRange(presetRange(value, today))
  }

  const periodLabel = `${shortDate(range.from)} – ${shortDate(range.to)}`
  const fileSuffix = `${range.from}_${range.to}`
  const scope = isAdmin
    ? vetId
      ? (vets.find((v) => v.id === vetId)?.name ?? 'Un veterinario')
      : 'Todos los veterinarios'
    : 'Tus datos'

  return (
    <>
      <PageHeader
        title="Reportes"
        subtitle={
          isAdmin
            ? 'Citas, atenciones y pacientes de la clínica en el período que elijas.'
            : 'Tus citas, atenciones y pacientes en el período que elijas.'
        }
      />

      <Card className={styles.filters}>
        <Select
          label="Período"
          value={preset}
          onChange={(e) => choosePreset(e.target.value as Preset)}
        >
          <option value="mes">Este mes</option>
          <option value="mes-anterior">Mes anterior</option>
          <option value="30-dias">Últimos 30 días</option>
          <option value="anio">Este año</option>
          <option value="personalizado">Personalizado</option>
        </Select>
        <label className={styles.date}>
          <span>Desde</span>
          <input
            type="date"
            value={range.from}
            onChange={(e) => {
              setPreset('personalizado')
              setRange((r) => ({ ...r, from: e.target.value }))
            }}
          />
        </label>
        <label className={styles.date}>
          <span>Hasta</span>
          <input
            type="date"
            value={range.to}
            min={range.from}
            onChange={(e) => {
              setPreset('personalizado')
              setRange((r) => ({ ...r, to: e.target.value }))
            }}
          />
        </label>
        {isAdmin && (
          <Select label="Veterinario" value={vetId} onChange={(e) => setVetId(e.target.value)}>
            <option value="">Todos</option>
            {vets.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </Select>
        )}
      </Card>

      {(rangeError || error) && (
        <p className={styles.error} role="alert">
          {rangeError || error}
        </p>
      )}

      {!reports && !error && !rangeError && (
        <Card className={styles.status} role="status">
          Generando los reportes…
        </Card>
      )}

      {reports && (
        <>
          <p className={styles.scope}>
            {scope} · {periodLabel}
          </p>

          <div className={styles.tiles}>
            <StatTile label="Citas en el período" value={reports.status.total} />
            <StatTile label="Atenciones clínicas" value={reports.vets.total} />
            <StatTile label="Mascotas atendidas" value={reports.pets.total} />
          </div>

          <div className={styles.grid}>
            <Card className={styles.panel}>
              <PanelHead
                title="Citas por estado"
                subtitle="Según la fecha de la cita"
                onExport={() =>
                  downloadCsv(
                    `citas-por-estado_${fileSuffix}.csv`,
                    ['Estado', 'Citas'],
                    reports.status.items.map((i) => [i.label, i.count]),
                  )
                }
              />
              <BarList
                unit="citas"
                total={reports.status.total}
                rows={reports.status.items.map((i) => ({
                  key: String(i.statusId),
                  label: i.label,
                  value: i.count,
                }))}
                empty="No hay citas en este período."
              />
            </Card>

            <Card className={styles.panel}>
              <PanelHead
                title="Atenciones por veterinario"
                subtitle="Atenciones clínicas registradas"
                onExport={() =>
                  downloadCsv(
                    `atenciones-por-veterinario_${fileSuffix}.csv`,
                    ['Veterinario', 'Atenciones', 'Mascotas distintas', 'Activo'],
                    reports.vets.items.map((i) => [i.vetName, i.attentions, i.pets, i.active ? 'Sí' : 'No']),
                  )
                }
              />
              <BarList
                unit="atenciones"
                total={reports.vets.total}
                rows={reports.vets.items.map((i) => ({
                  key: String(i.vetId),
                  label: i.active ? i.vetName : `${i.vetName} (inactivo)`,
                  value: i.attentions,
                  detail: `${i.pets} ${i.pets === 1 ? 'mascota' : 'mascotas'}`,
                }))}
                empty="No hay veterinarios con atenciones en este período."
              />
            </Card>
          </div>

          <Card className={styles.panel}>
            <PanelHead
              title="Mascotas atendidas"
              subtitle="De la atención más reciente a la más antigua"
              onExport={() =>
                downloadCsv(
                  `mascotas-atendidas_${fileSuffix}.csv`,
                  ['Mascota', 'Raza', 'Propietario', 'Atenciones', 'Última atención'],
                  reports.pets.items.map((i) => [i.petName, i.breed, i.owner, i.attentions, i.lastAttention]),
                )
              }
            />
            {reports.pets.items.length === 0 ? (
              <p className={styles.empty}>No se atendió ninguna mascota en este período.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Mascota</th>
                      <th>Raza</th>
                      <th>Propietario</th>
                      <th className={styles.num}>Atenciones</th>
                      <th>Última atención</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.pets.items.map((p) => (
                      <tr key={p.petId}>
                        <td>
                          <Link to={`/personal/mascotas/${p.petId}`}>
                            <strong>{p.petName}</strong>
                          </Link>
                        </td>
                        <td>{p.breed || '—'}</td>
                        <td>{p.owner}</td>
                        <td className={styles.num}>{p.attentions}</td>
                        <td>{longDate(p.lastAttention)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </>
  )
}

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <Card className={styles.tile}>
      <span className={styles.tileLabel}>{label}</span>
      <strong className={styles.tileValue}>{value.toLocaleString('es')}</strong>
    </Card>
  )
}

function PanelHead({
  title,
  subtitle,
  onExport,
}: {
  title: string
  subtitle: string
  onExport: () => void
}) {
  return (
    <div className={styles.panelHead}>
      <div>
        <h2>{title}</h2>
        <small>{subtitle}</small>
      </div>
      <Button variant="secondary" icon="clipboard" onClick={onExport}>
        CSV
      </Button>
    </div>
  )
}

interface BarRow {
  key: string
  label: string
  value: number
  /** Dato secundario junto al valor (p. ej. número de mascotas). */
  detail?: string
}

/**
 * Barras horizontales de una sola serie: un solo color (sin leyenda; el título dice qué se
 * mide), barra fina con extremo redondeado y el valor en la punta. Cada fila es enfocable y
 * muestra un aviso con el detalle al pasar el ratón o con el teclado.
 */
function BarList({
  rows,
  total,
  unit,
  empty,
}: {
  rows: BarRow[]
  total: number
  unit: string
  empty: string
}) {
  const max = Math.max(...rows.map((r) => r.value), 0)
  if (rows.length === 0 || total === 0) return <p className={styles.empty}>{empty}</p>

  return (
    <ul className={styles.bars}>
      {rows.map((r) => {
        const share = total > 0 ? Math.round((r.value / total) * 100) : 0
        const tip = `${r.label}: ${r.value} ${unit} (${share}%)${r.detail ? ` · ${r.detail}` : ''}`
        return (
          <li key={r.key} className={styles.barRow} tabIndex={0} aria-label={tip} data-tip={tip}>
            <span className={styles.barLabel}>{r.label}</span>
            <span className={styles.barTrack}>
              {r.value > 0 && (
                // Deja sitio al valor en la punta para que nunca se recorte.
                <span
                  className={styles.bar}
                  style={{ width: `calc((100% - 112px) * ${r.value / max})` }}
                />
              )}
              <span className={styles.barValue}>
                {r.value}
                {r.detail && <small> · {r.detail}</small>}
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
