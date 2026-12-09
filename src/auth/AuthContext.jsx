// Кто сейчас вошёл. Доступно во всех компонентах через useAuth().
// На бэкенде нет эндпоинта профиля (/me), поэтому пользователя берём из ответа /auth/login/
// и храним в localStorage вместе с токенами.
import { createContext, useContext, useEffect, useState } from 'react'
import api, { session } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (session.access ? session.user : null))

  useEffect(() => {
    const onLogout = () => setUser(null)
    window.addEventListener('cc:logout', onLogout)
    return () => window.removeEventListener('cc:logout', onLogout)
  }, [])

  const login = async (identifier, password) => {
    const { data } = await api.post('/auth/login/', { identifier, password })
    session.save(data)
    setUser(data.user)
    return data.user
  }

  const register = async (form) => {
    const { data } = await api.post('/auth/register/', form)
    return data
  }

  const verifyEmail = (email, code) => api.post('/auth/verify-email/', { email, code })
  const resendCode = (email) => api.post('/auth/resend-code/', { email })

  const logout = () => {
    session.clear()
    setUser(null)
  }

  const role = user?.role
  const value = {
    user,
    login,
    register,
    verifyEmail,
    resendCode,
    logout,
    isResident: role === 'RESIDENT',
    isStaff: role === 'STAFF' || role === 'ADMIN',
    isAdmin: role === 'ADMIN',
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
