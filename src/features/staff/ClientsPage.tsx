import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Icon } from '../../components/ui/Icon'
import { Toggle } from '../../components/ui/Toggle'
import { ApiError } from '../../lib/api'
import { fromApiDate, shortDate } from '../../utils/date'
import { clientName, searchClients, type Client, type TempPasswordResult } from './clientsApi'
import { NewClientDialog } from './NewClientDialog'
import { CredentialsDialog } from './CredentialsDialog'
import styles from './ClientsPage.module.css'

const SEARCH_DELAY_MS = 300

/** Listado y búsqueda de propietarios (tutores) para el personal. */
export function ClientsPage() {
  const [query, setQuery] = useState('')
  const [includeInactive, setIncludeInactive] = useState(false)
  const [clients, setClients] = useState<Client[] | null>(null)
  const [error, setError] = useState('')
  const [searchParams] = useSearchParams()
  const [creating, setCreating] = useState(() => searchParams.get('nuevo') === '1')
  const [created, setCreated] = useState<TempPasswordResult | null>(null)
  // Al registrar un tutor se vuelve a cargar la lista.
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      searchClients(query, includeInactive)
        .then((list) => {
          if (!active) return
          setClients(list)
          setError('')
        })
        .catch(
          (err: unknown) =>
            active && setError(err instanceof ApiError ? err.message : 'No pudimos cargar los tutores.'),
        )
    }, SEARCH_DELAY_MS)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [query, includeInactive, reloadKey])

  return (
    <>
      <PageHeader
        title="Tutores"
        subtitle="Los propietarios de los pacientes de la clínica."
        action={
          <Button icon="plus" onClick={() => setCreating(true)}>
            Nuevo tutor
          </Button>
        }
      />

      <Card className={styles.panel}>
        <div className={styles.filters}>
          <label className={styles.search}>
            <Icon name="mail" size={16} />
            <input
              type="search"
              placeholder="Buscar por nombre, usuario o correo…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Buscar tutor"
            />
          </label>
          <Toggle
            label="Incluir inactivos"
            checked={includeInactive}
            onChange={setIncludeInactive}
          />
        </div>

        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : clients === null ? (
          <p className={styles.empty} role="status">
            Cargando tutores…
          </p>
        ) : clients.length === 0 ? (
          <p className={styles.empty}>No hay tutores que coincidan con la búsqueda.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Tutor/a</th>
                  <th>Teléfono</th>
                  <th>Correo</th>
                  <th>Alta</th>
                  <th>Estado</th>
                  <th>
                    <span className={styles.srOnly}>Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.clienteId}>
                    <td>
                      <strong>{clientName(c)}</strong>
                    </td>
                    <td>{c.telefono || '—'}</td>
                    <td className={styles.email}>{c.email || '—'}</td>
                    <td>{c.fechaRegistro ? shortDate(fromApiDate(c.fechaRegistro)) : '—'}</td>
                    <td>
                      {c.activo === false ? (
                        <Badge tone="neutral">Inactivo</Badge>
                      ) : (
                        <Badge tone="success">Activo</Badge>
                      )}
                    </td>
                    <td>
                      <Link to={`/personal/tutores/${c.clienteId}`}>Ver ficha →</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {clients && clients.length > 0 && (
          <p className={styles.footer}>
            {clients.length} {clients.length === 1 ? 'tutor' : 'tutores'}
          </p>
        )}
      </Card>

      {creating && (
        <NewClientDialog
          onClose={() => setCreating(false)}
          onCreated={(result) => {
            setCreating(false)
            setCreated(result)
            setReloadKey((k) => k + 1)
          }}
        />
      )}
      {created && (
        <CredentialsDialog
          title="Tutor registrado"
          description={`Entrega estos datos a ${clientName(created.client)}. Al iniciar sesión tendrá que elegir su propia contraseña.`}
          username={created.client.username}
          password={created.tempPassword}
          recordLink={{ to: `/personal/tutores/${created.client.clienteId}`, label: 'Ir a su ficha' }}
          onClose={() => setCreated(null)}
        />
      )}
    </>
  )
}
