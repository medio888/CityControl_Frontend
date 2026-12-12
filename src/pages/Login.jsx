import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { errorText } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import AuthLayout from '../components/AuthLayout'
import { ErrorAlert } from '../components/Feedback'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({
    identifier: location.state?.email || '',
    password: '',
  })
  const [error, setError] = useState('')
  const [notVerified, setNotVerified] = useState(false)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()

    setBusy(true)
    setError('')
    setNotVerified(false)

    try {
      await login(form.identifier.trim(), form.password)
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(errorText(err))
      setNotVerified(
        err.response?.status === 403 &&
        err.response?.data?.code === 'email_not_verified'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Вход"
      subtitle="Войдите по email или номеру телефона"
    >
      {location.state?.verified && (
        <div className="alert alert-success">
          <i className="bi bi-check-circle-fill me-2" />
          Email подтверждён. Теперь войдите в аккаунт.
        </div>
      )}

      {error && (
        <ErrorAlert>
          {error}

          {notVerified && (
            <div className="mt-2">
              <Link
                to={`/verify?email=${encodeURIComponent(form.identifier.trim())}`}
              >
                Подтвердить email
              </Link>
            </div>
          )}
        </ErrorAlert>
      )}

      <form onSubmit={onSubmit} className="d-grid gap-3">
        <div>
          <label className="form-label" htmlFor="identifier">
            Email или телефон
          </label>

          <div className="input-icon">
            <i className="bi bi-person" />
            <input
              id="identifier"
              type="text"
              className="form-control"
              autoComplete="username"
              required
              value={form.identifier}
              onChange={(e) =>
                setForm({ ...form, identifier: e.target.value })
              }
              placeholder="you@mail.kg или +996..."
            />
          </div>
        </div>

        <div>
          <label className="form-label" htmlFor="password">
            Пароль
          </label>

          <div className="input-icon">
            <i className="bi bi-lock" />
            <input
              id="password"
              type="password"
              className="form-control"
              autoComplete="current-password"
              required
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={busy}
        >
          {busy ? (
            <span className="spinner-border spinner-border-sm me-2" />
          ) : (
            <i className="bi bi-box-arrow-in-right me-2" />
          )}
          {busy ? 'Выполняется вход...' : 'Войти'}
        </button>
      </form>

      <p className="text-muted mt-4 mb-0">
        Нет аккаунта?{' '}
        <Link to="/register">Зарегистрироваться</Link>
      </p>
    </AuthLayout>
  )
}
