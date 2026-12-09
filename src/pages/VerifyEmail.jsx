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
  const [info, setInfo] = useState(params.get('sent') ? 'Мы отправили код на вашу почту. Он действует 5 минут.' : '')
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await verifyEmail(email.trim(), code)
      navigate('/login', { state: { verified: true, email: email.trim() } })
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const onResend = async () => {
    setError('')
    setInfo('')
    try {
      await resendCode(email.trim())
      setInfo('Новый код отправлен.')
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <AuthLayout title="Подтверждение email" subtitle="Введите 6-значный код из письма">
      <SuccessAlert>{info}</SuccessAlert>
      <ErrorAlert>{error}</ErrorAlert>
      <form onSubmit={onSubmit} className="d-grid gap-3">
        <div>
          <label className="form-label" htmlFor="email">Email</label>
          <input id="email" type="email" className="form-control" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="form-label" htmlFor="code">Код</label>
          <input id="code" className="form-control code-input" inputMode="numeric" maxLength={6} minLength={6} required
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="••••••" />
        </div>
        <button className="btn btn-primary btn-lg" disabled={busy || code.length !== 6}>
          {busy ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-shield-check" />}
          Подтвердить
        </button>
        <button type="button" className="btn btn-soft" onClick={onResend} disabled={!email}>
          <i className="bi bi-arrow-repeat" />Отправить код ещё раз
        </button>
      </form>
      <p className="text-muted mt-4 mb-0"><Link to="/login">Вернуться ко входу</Link></p>
    </AuthLayout>
  )
}
