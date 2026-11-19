import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { StaffShell } from '../components/layout/StaffShell'
import { AppointmentFormPage } from '../features/appointments/AppointmentFormPage'
import { AppointmentsPage } from '../features/appointments/AppointmentsPage'
import { ChangePasswordPage } from '../features/auth/ChangePasswordPage'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { PetHistoryPage } from '../features/history/PetHistoryPage'
import { HomePage } from '../features/home/HomePage'
import { NotificationsPage } from '../features/notifications/NotificationsPage'
import { PetsPage } from '../features/pets/PetsPage'
import { ProfilePage } from '../features/profile/ProfilePage'
import { AgendaPage } from '../features/staff/AgendaPage'
import { AttentionPage } from '../features/staff/AttentionPage'
import { ClientDetailPage } from '../features/staff/ClientDetailPage'
import { ClientsPage } from '../features/staff/ClientsPage'
import { NewAppointmentPage } from '../features/staff/NewAppointmentPage'
import { PanelPage } from '../features/staff/PanelPage'
import { ReportsPage } from '../features/staff/ReportsPage'
import { SchedulesPage } from '../features/staff/SchedulesPage'
import { StaffNoticesPage } from '../features/staff/StaffNoticesPage'
import { StaffPetHistoryPage } from '../features/staff/StaffPetHistoryPage'
import { TeamPage } from '../features/staff/TeamPage'
import { CHANGE_PASSWORD_PATH } from '../lib/session'
import { AppDataProvider } from './AppDataContext'
import { InboxProvider } from './InboxContext'
import { RequireAuth } from './RequireAuth'

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/acceso" replace /> },
  { path: '/acceso', element: <LoginPage /> },
  { path: '/registro', element: <RegisterPage /> },
  {
    // Cualquier usuario con sesión; obligatoria si entró con una contraseña temporal.
    path: CHANGE_PASSWORD_PATH,
    element: (
      <RequireAuth roles={['CLIENTE', 'VETERINARIO', 'ADMIN']}>
        <ChangePasswordPage />
      </RequireAuth>
    ),
  },
  {
    // Zona del tutor (rol CLIENTE): comparte mascotas, citas y notificaciones.
    element: (
      <RequireAuth roles={['CLIENTE']}>
        <InboxProvider>
          <AppDataProvider>
            <Outlet />
          </AppDataProvider>
        </InboxProvider>
      </RequireAuth>
    ),
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/inicio', element: <HomePage /> },
          { path: '/mis-citas', element: <AppointmentsPage /> },
          { path: '/reservar', element: <AppointmentFormPage /> },
          { path: '/mis-citas/:id/modificar', element: <AppointmentFormPage /> },
          { path: '/mis-mascotas', element: <PetsPage /> },
          { path: '/mis-mascotas/:id', element: <PetHistoryPage /> },
          { path: '/notificaciones', element: <NotificationsPage /> },
          { path: '/mi-perfil', element: <ProfilePage /> },
        ],
      },
    ],
  },
  {
    // Zona del personal (veterinarios y administración).
    path: '/personal',
    element: (
      <RequireAuth roles={['VETERINARIO', 'ADMIN']}>
        <InboxProvider>
          <StaffShell />
        </InboxProvider>
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="panel" replace /> },
      { path: 'panel', element: <PanelPage /> },
      { path: 'agenda', element: <AgendaPage /> },
      { path: 'atencion/:id', element: <AttentionPage /> },
      { path: 'citas/nueva', element: <NewAppointmentPage /> },
      { path: 'tutores', element: <ClientsPage /> },
      { path: 'tutores/:id', element: <ClientDetailPage /> },
      { path: 'mascotas/:id', element: <StaffPetHistoryPage /> },
      { path: 'equipo', element: <TeamPage /> },
      { path: 'reportes', element: <ReportsPage /> },
      { path: 'avisos', element: <StaffNoticesPage /> },
      { path: 'horarios', element: <SchedulesPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/acceso" replace /> },
])
