import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { errorText, fieldErrors } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import AuthLayout from '../components/AuthLayout'
import { ErrorAlert } from '../components/Feedback'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ full_name: '', email: '', phone_number: '', password: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setErrors({})
    try {
      const payload = { ...form, phone_number: form.phone_number.trim() || null }
      await register(payload)
      navigate(`/verify?email=${encodeURIComponent(form.email.trim().toLowerCase())}&sent=1`)
    } catch (err) {
      const fe = fieldErrors(err)
      setErrors(fe)
      if (!Object.keys(fe).length) setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const field = (key, label, props = {}) => (
    <div>
      <label className="form-label" htmlFor={key}>{label}</label>
      <input id={key} className={`form-control${errors[key] ? ' is-invalid' : ''}`} value={form[key]} onChange={set(key)} {...props} />
      {errors[key] && <div className="invalid-feedback">{errors[key]}</div>}
    </div>
  )

  return (
    <AuthLayout title="Регистрация жителя" subtitle="После регистрации на почту придёт 6-значный код">
      <ErrorAlert>{error}</ErrorAlert>
      <form onSubmit={onSubmit} className="d-grid gap-3">
        {field('full_name', 'Имя и фамилия', { placeholder: 'Айбек Токтогулов', autoComplete: 'name' })}
        {field('email', 'Email', { type: 'email', required: true, autoComplete: 'email' })}
        {field('phone_number', 'Телефон (необязательно)', { placeholder: '+996 700 123 456', autoComplete: 'tel' })}
        {field('password', 'Пароль', { type: 'password', required: true, minLength: 8, autoComplete: 'new-password' })}
        <small className="text-muted mt-n2">Минимум 8 символов.</small>
        <button className="btn btn-primary btn-lg" disabled={busy}>
          {busy ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-person-plus" />}
          Зарегистрироваться
        </button>
      </form>
      <p className="text-muted mt-4 mb-0">Уже есть аккаунт? <Link to="/login">Войти</Link></p>
    </AuthLayout>
  )
}
