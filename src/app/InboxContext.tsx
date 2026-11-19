import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  getInbox,
  liveNotice,
  markAllNoticesRead,
  markNoticeRead,
  NOTICE_TYPES,
  type Notice,
} from '../features/notifications/inboxApi'
import { apiUrl } from '../lib/api'
import { getSession } from '../lib/session'
import type { AppNotification } from '../types'

/** Estado de la conexión de notificaciones en tiempo real (SSE). */
export type LiveStatus = 'connecting' | 'open' | 'closed'

/**
 * Evento del navegador que se lanza cuando llega un aviso de citas por SSE, para que las
 * pantallas con citas (mis citas, agenda, panel) se recarguen sin depender de este contexto.
 */
export const APPOINTMENTS_CHANGED = 'vetalia:citas-cambiadas'

interface InboxState {
  /** Avisos guardados del usuario, del más reciente al más antiguo. */
  notices: Notice[]
  unread: number
  status: 'loading' | 'ready' | 'error'
  reload: () => Promise<void>
  markRead: (noticeId: number) => Promise<void>
  markAllRead: () => Promise<void>
  liveStatus: LiveStatus
  /** Último aviso recibido en vivo, para el aviso emergente. */
  toast: AppNotification | null
  dismissToast: () => void
}

const InboxContext = createContext<InboxState | null>(null)

/** Bandeja de avisos guardados (CIT-09) y canal en tiempo real, para cualquier rol. */
export function InboxProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([])
  const [unread, setUnread] = useState(0)
  const [status, setStatus] = useState<InboxState['status']>('loading')
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('connecting')
  const [toast, setToast] = useState<AppNotification | null>(null)
  const dismissToast = useCallback(() => setToast(null), [])

  const reload = useCallback(async () => {
    try {
      const inbox = await getInbox()
      setNotices(inbox.items)
      setUnread(inbox.unread)
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    let active = true
    getInbox()
      .then((inbox) => {
        if (!active) return
        setNotices(inbox.items)
        setUnread(inbox.unread)
        setStatus('ready')
      })
      .catch(() => active && setStatus('error'))
    return () => {
      active = false
    }
  }, [])

  // Canal en tiempo real. EventSource no admite encabezados, así que el token va en la URL
  // (así lo exige el backend). Se reconecta solo si la conexión se corta.
  useEffect(() => {
    const token = getSession()?.token
    if (!token) return
    const source = new EventSource(
      apiUrl(`/integrador/notifications/connection?token=${encodeURIComponent(token)}`),
    )
    source.addEventListener('open', () => setLiveStatus('open'))
    for (const type of NOTICE_TYPES) {
      source.addEventListener(type, (event) => {
        try {
          setToast(liveNotice(type, JSON.parse((event as MessageEvent<string>).data)))
        } catch {
          // Evento sin datos legibles: igualmente se recarga la bandeja.
        }
        // El aviso ya quedó guardado en el backend: la bandeja lo trae con su id.
        void reload()
        window.dispatchEvent(new Event(APPOINTMENTS_CHANGED))
      })
    }
    source.addEventListener('error', () => {
      // Sin sesión (cerrada o vencida) no tiene sentido seguir reintentando.
      if (!getSession()) source.close()
      setLiveStatus(source.readyState === EventSource.CLOSED ? 'closed' : 'connecting')
    })
    return () => source.close()
  }, [reload])

  const markRead = useCallback(async (noticeId: number) => {
    setNotices((list) => list.map((n) => (n.noticeId === noticeId ? { ...n, read: true } : n)))
    setUnread((u) => Math.max(0, u - 1))
    await markNoticeRead(noticeId).catch(() => undefined)
  }, [])

  const markAllRead = useCallback(async () => {
    setNotices((list) => list.map((n) => ({ ...n, read: true })))
    setUnread(0)
    await markAllNoticesRead().catch(() => undefined)
  }, [])

  const value = useMemo<InboxState>(
    () => ({ notices, unread, status, reload, markRead, markAllRead, liveStatus, toast, dismissToast }),
    [notices, unread, status, reload, markRead, markAllRead, liveStatus, toast, dismissToast],
  )

  return <InboxContext.Provider value={value}>{children}</InboxContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useInbox() {
  const ctx = useContext(InboxContext)
  if (!ctx) throw new Error('useInbox debe usarse dentro de InboxProvider')
  return ctx
}

/** Ejecuta `onChange` cada vez que llega por SSE un aviso de citas (creada, cancelada, reprogramada). */
// eslint-disable-next-line react-refresh/only-export-components
export function useAppointmentsChanged(onChange: () => void) {
  useEffect(() => {
    window.addEventListener(APPOINTMENTS_CHANGED, onChange)
    return () => window.removeEventListener(APPOINTMENTS_CHANGED, onChange)
  }, [onChange])
}
