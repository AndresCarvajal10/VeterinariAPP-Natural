import { useEffect, useState } from 'react'
import { Checkbox } from '../../components/ui/Checkbox'
import { ApiError } from '../../lib/api'
import { getPreferences, updatePreference, type NoticePreference } from './inboxApi'
import styles from './NoticePreferences.module.css'

/**
 * Tipos de aviso que recibe el usuario (`GET/PUT /notifications/preferences`). Un tipo
 * desactivado ni se guarda en la bandeja ni llega en tiempo real.
 */
export function NoticePreferences() {
  const [prefs, setPrefs] = useState<NoticePreference[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getPreferences()
      .then((list) => active && setPrefs(list))
      .catch(
        (err: unknown) =>
          active && setError(err instanceof ApiError ? err.message : 'No pudimos cargar tus preferencias.'),
      )
    return () => {
      active = false
    }
  }, [])

  const toggle = async (tipo: string, activa: boolean) => {
    setBusy(tipo)
    setError('')
    try {
      setPrefs(await updatePreference(tipo, activa))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar el cambio.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className={styles.prefs}>
      <p className={styles.title}>Qué avisos quieres recibir</p>
      {prefs === null && !error && <p className={styles.muted}>Cargando…</p>}
      {prefs?.map((p) => (
        <Checkbox
          key={p.tipo}
          checked={p.activa}
          disabled={busy !== null}
          onChange={(e) => void toggle(p.tipo, e.target.checked)}
        >
          <span className={styles.option}>
            <strong>{p.titulo}</strong>
            <small>{p.descripcion}</small>
          </span>
        </Checkbox>
      ))}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
