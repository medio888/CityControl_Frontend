import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { errorText } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import AuthLayout from '../components/AuthLayout'
import { ErrorAlert, SuccessAlert } from '../components/Feedback'

export default function VerifyEmail() {
  const { verifyEmail, resendCode } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [email, setEmail] = useState(params.get('email') || '')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState(
    params.get('sent')
      ? 'Мы отправили код на вашу почту. Он действует 5 минут.'
      : ''
  )
  const [busy, setBusy] = useState(false)
  const [resendBusy, setResendBusy] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()

    setBusy(true)
    setError('')
    setInfo('')

    try {
      await verifyEmail(email.trim(), code)
      navigate('/login', {
        replace: true,
        state: {
          verified: true,
          email: email.trim(),
        },
      })
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const onResend = async () => {
    if (!email.trim()) return

    setError('')
    setInfo('')
    setResendBusy(true)

    try {
      await resendCode(email.trim())
      setInfo('Новый код отправлен на вашу электронную почту.')
    } catch (err) {
      setError(errorText(err))
    } finally {
      setResendBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Подтверждение email"
      subtitle="Остался последний шаг — подтвердите свою электронную почту."
    >
      <div className="text-center mb-4">
        <div
          className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10 text-primary mb-3"
          style={{ width: 76, height: 76 }}
        >
          <i className="bi bi-envelope-check" style={{ fontSize: 34 }} />
        </div>

        <h2 className="h5 mb-2">Проверьте свою почту</h2>

        <p className="text-muted small mb-0">
          Мы отправили вам письмо с шестизначным кодом подтверждения.
          Введите его ниже.
        </p>
      </div>

      <SuccessAlert>{info}</SuccessAlert>
      <ErrorAlert>{error}</ErrorAlert>

      <form onSubmit={onSubmit} className="d-grid gap-3">
        <div>
          <label className="form-label" htmlFor="email">
            Электронная почта
          </label>

          <div className="input-icon">
            <i className="bi bi-envelope" />

            <input
              id="email"
              type="email"
              className="form-control"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <label className="form-label" htmlFor="code">
            Код подтверждения
          </label>

          <input
            id="code"
            type="text"
            className="form-control code-input text-center"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            minLength={6}
            pattern="[0-9]{6}"
            required
            value={code}
            onChange={(e) =>
              setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
            }
            placeholder="000000"
          />

          <div className="form-text">
            Код состоит из 6 цифр и действует 5 минут.
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={busy || code.length !== 6 || !email.trim()}
        >
          {busy ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" />
              Проверяем код...
            </>
          ) : (
            <>
              <i className="bi bi-shield-check me-2" />
              Подтвердить email
            </>
          )}
        </button>

        <button
          type="button"
          className="btn btn-soft"
          onClick={onResend}
          disabled={resendBusy || busy || !email.trim()}
        >
          {resendBusy ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" />
              Отправляем...
            </>
          ) : (
            <>
              <i className="bi bi-arrow-repeat me-2" />
              Отправить код повторно
            </>
          )}
        </button>
      </form>

      <p className="text-muted text-center mt-4 mb-0">
        Уже подтвердили email?{' '}
        <Link to="/login">Вернуться ко входу</Link>
      </p>
    </AuthLayout>
  )
}
