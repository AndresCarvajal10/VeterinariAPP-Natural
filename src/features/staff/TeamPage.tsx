import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useSession } from '../../app/SessionContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Dialog } from '../../components/ui/Dialog'
import { Toggle } from '../../components/ui/Toggle'
import { ApiError } from '../../lib/api'
import { CredentialsDialog } from './CredentialsDialog'
import styles from './ClientsPage.module.css'
import { VetFormDialog } from './VetFormDialog'
import { listStaffVets, setVetActive, vetName, type StaffVet } from './vetsApi'

const errorText = (error: unknown, fallback: string) =>
  error instanceof ApiError ? error.message : fallback

/** Gestión de veterinarios (RF-05): alta con usuario, edición e inactivación. Solo ADMIN. */
export function TeamPage() {
  const { user } = useSession()
  const [includeInactive, setIncludeInactive] = useState(false)
  const [vets, setVets] = useState<StaffVet[] | null>(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState<{ vet?: StaffVet } | null>(null)
  const [created, setCreated] = useState<{ vet: StaffVet; password: string } | null>(null)
  const [toToggle, setToToggle] = useState<StaffVet | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const reload = useCallback(async () => {
    try {
      setVets(await listStaffVets(includeInactive))
      setError('')
    } catch (err) {
      setError(errorText(err, 'No pudimos cargar el equipo.'))
    }
  }, [includeInactive])

  useEffect(() => {
    let active = true
    listStaffVets(includeInactive)
      .then((list) => active && setVets(list))
      .catch((err: unknown) => active && setError(errorText(err, 'No pudimos cargar el equipo.')))
    return () => {
      active = false
    }
  }, [includeInactive])

  if (user.role !== 'ADMIN') return <Navigate to="/personal/agenda" replace />

  const toggle = async () => {
    if (!toToggle) return
    setBusy(true)
    setActionError('')
    try {
      await setVetActive(toToggle.medicoId, toToggle.activo === false)
      await reload()
      setToToggle(null)
    } catch (err) {
      setActionError(errorText(err, 'No pudimos cambiar el estado.'))
      setToToggle(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Equipo"
        subtitle="Veterinarios de la clínica y sus accesos."
        action={
          <Button icon="plus" onClick={() => setForm({})}>
            Nuevo veterinario
          </Button>
        }
      />

      <Card className={styles.panel}>
        <div className={styles.filters}>
          <Toggle label="Incluir inactivos" checked={includeInactive} onChange={setIncludeInactive} />
        </div>

        {(error || actionError) && (
          <p className={styles.error} role="alert">
            {error || actionError}
          </p>
        )}

        {vets === null && !error ? (
          <p className={styles.empty} role="status">
            Cargando el equipo…
          </p>
        ) : vets && vets.length === 0 ? (
          <p className={styles.empty}>No hay veterinarios.</p>
        ) : (
          vets && (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Veterinario/a</th>
                    <th>Usuario</th>
                    <th>Teléfono</th>
                    <th>Correo</th>
                    <th>Estado</th>
                    <th>
                      <span className={styles.srOnly}>Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {vets.map((v) => {
                    const inactive = v.activo === false
                    return (
                      <tr key={v.medicoId}>
                        <td>
                          <strong>{vetName(v)}</strong>
                        </td>
                        <td>{v.username}</td>
                        <td>{v.telefono || '—'}</td>
                        <td className={styles.email}>{v.email}</td>
                        <td>
                          {inactive ? (
                            <Badge tone="neutral">Inactivo</Badge>
                          ) : (
                            <Badge tone="success">Activo</Badge>
                          )}
                        </td>
                        <td>
                          <div className={styles.rowActions}>
                            {!inactive && (
                              <Button variant="secondary" icon="edit" onClick={() => setForm({ vet: v })}>
                                Editar
                              </Button>
                            )}
                            <Button
                              variant={inactive ? 'secondary' : 'dangerText'}
                              onClick={() => setToToggle(v)}
                            >
                              {inactive ? 'Reactivar' : 'Inactivar'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )
        )}
      </Card>

      {form && (
        <VetFormDialog
          vet={form.vet}
          onClose={() => setForm(null)}
          onSaved={(vet, password) => {
            setForm(null)
            if (password) setCreated({ vet, password })
            void reload()
          }}
        />
      )}

      {created && (
        <CredentialsDialog
          title="Veterinario dado de alta"
          description={`Entrega estos datos a ${vetName(created.vet)}. Podrá cambiar la contraseña al entrar.`}
          username={created.vet.username}
          password={created.password}
          passwordLabel="Contraseña inicial"
          note="Por seguridad, esta contraseña no se guarda a la vista: cópiala ahora."
          onClose={() => setCreated(null)}
        />
      )}

      {toToggle && (
        <Dialog
          title={`¿${toToggle.activo === false ? 'Reactivar' : 'Inactivar'} a ${vetName(toToggle)}?`}
          description={
            toToggle.activo === false
              ? 'Podrá volver a iniciar sesión y aparecerá de nuevo para agendar citas.'
              : 'No podrá iniciar sesión ni se le podrán agendar citas nuevas. Sus citas y registros se conservan.'
          }
          icon="stethoscope"
          tone={toToggle.activo === false ? 'default' : 'danger'}
          onClose={() => setToToggle(null)}
        >
          <div className={styles.dialogActions}>
            <Button variant="secondary" onClick={() => setToToggle(null)}>
              Cancelar
            </Button>
            <Button
              variant={toToggle.activo === false ? 'primary' : 'danger'}
              disabled={busy}
              onClick={() => void toggle()}
            >
              {busy ? 'Guardando…' : toToggle.activo === false ? 'Sí, reactivar' : 'Sí, inactivar'}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  )
}
