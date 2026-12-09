// Пускает на страницу только вошедших. staff — только сотрудники и админы, admin — только админы.
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function RequireAuth({ staff, admin, children }) {
  const { user, isStaff, isAdmin } = useAuth()
  const location = useLocation()

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if ((staff && !isStaff) || (admin && !isAdmin)) return <Navigate to="/" replace />
  return children
}
