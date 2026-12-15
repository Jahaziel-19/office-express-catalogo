import { Navigate, Outlet } from 'react-router-dom'

import { PageLoader } from '../components/ui/Spinner'
import { useAuth } from '../context/useAuth'

/** Bloquea el acceso al panel si no hay sesión iniciada. */
export function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) return <PageLoader />
  if (!user) return <Navigate to="/acceso" replace />

  return <Outlet />
}
