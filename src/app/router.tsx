import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { AppointmentFormPage } from '../features/appointments/AppointmentFormPage'
import { AppointmentsPage } from '../features/appointments/AppointmentsPage'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { HomePage } from '../features/home/HomePage'
import { NotificationsPage } from '../features/notifications/NotificationsPage'
import { PetHistoryPage } from '../features/history/PetHistoryPage'
import { PetsPage } from '../features/pets/PetsPage'
import { ProfilePage } from '../features/profile/ProfilePage'
import { AppDataProvider } from './AppDataContext'
import { RequireAuth } from './RequireAuth'

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/acceso" replace /> },
  { path: '/acceso', element: <LoginPage /> },
  { path: '/registro', element: <RegisterPage /> },
  {
    // Zona del cliente: requiere sesión y comparte el estado de citas y notificaciones.
    element: (
      <RequireAuth>
        <AppDataProvider>
          <Outlet />
        </AppDataProvider>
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
  { path: '*', element: <Navigate to="/acceso" replace /> },
])
