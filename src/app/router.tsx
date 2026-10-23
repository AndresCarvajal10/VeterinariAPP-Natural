import { createBrowserRouter, Navigate } from 'react-router-dom'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/acceso" replace /> },
  { path: '/acceso', element: <LoginPage /> },
  { path: '/registro', element: <RegisterPage /> },
])
