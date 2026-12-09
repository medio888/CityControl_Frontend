import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import RequireAuth from './components/RequireAuth'
import Analytics from './pages/Analytics'
import Assignments from './pages/Assignments'
import AuditLog from './pages/AuditLog'
import Directory from './pages/Directory'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Notifications from './pages/Notifications'
import Profile from './pages/Profile'
import Register from './pages/Register'
import ReportDetail from './pages/ReportDetail'
import ReportForm from './pages/ReportForm'
import ReportList from './pages/ReportList'
import VerifyEmail from './pages/VerifyEmail'

export default function App() {
  const { user } = useAuth()
  const guest = (page) => (user ? <Navigate to="/" replace /> : page)
  return (
    <>
      <Navbar />
      <main className="container py-4 py-md-5">
        <Routes>
          <Route path="/login" element={guest(<Login />)} />
          <Route path="/register" element={guest(<Register />)} />
          <Route path="/verify" element={guest(<VerifyEmail />)} />
          <Route path="/" element={<RequireAuth><ReportList /></RequireAuth>} />
          <Route path="/reports/new" element={<RequireAuth><ReportForm /></RequireAuth>} />
          <Route path="/reports/:id" element={<RequireAuth><ReportDetail /></RequireAuth>} />
          <Route path="/reports/:id/edit" element={<RequireAuth><ReportForm /></RequireAuth>} />
          <Route path="/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />
          <Route path="/analytics" element={<RequireAuth staff><Analytics /></RequireAuth>} />
          <Route path="/assignments" element={<RequireAuth staff><Assignments /></RequireAuth>} />
          <Route path="/directory" element={<RequireAuth><Directory /></RequireAuth>} />
          <Route path="/audit" element={<RequireAuth admin><AuditLog /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
