import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import api, { asList } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { ROLE_LABEL } from '../utils/format'
import Avatar from './Avatar'

export default function Navbar() {
  const { user, isStaff, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [unread, setUnread] = useState(0)
  const link = ({ isActive }) => `nav-link text-nowrap${isActive ? ' active' : ''}`

  // счётчик непрочитанных уведомлений обновляем при каждом переходе по страницам
  useEffect(() => {
    if (!user) return
    let alive = true
    api
      .get('/notifications/', { params: { is_read: false } })
      .then(({ data }) => alive && setUnread(asList(data).length))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [user, location.pathname])

  const onLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="cc-nav">
      <div className="container d-flex flex-wrap align-items-center gap-2 py-2">
        <Link className="brand me-3" to="/">
          <span className="brand-mark"><i className="bi bi-geo-alt-fill" /></span>
          CityControl
        </Link>
        {user && (
          <nav className="nav main-nav flex-nowrap overflow-auto gap-1 order-3 order-xl-2">
            <NavLink className={link} to="/" end><i className="bi bi-list-task me-1" />Обращения</NavLink>
            <NavLink className={link} to="/reports/new"><i className="bi bi-plus-circle me-1" />Сообщить</NavLink>
            <NavLink className={link} to="/notifications">
              <i className="bi bi-bell me-1" />Уведомления
              {unread > 0 && <span className="nav-badge">{unread}</span>}
            </NavLink>
            {isStaff && (
              <>
                <NavLink className={link} to="/analytics"><i className="bi bi-bar-chart me-1" />Аналитика</NavLink>
                <NavLink className={link} to="/assignments"><i className="bi bi-arrow-left-right me-1" />Назначения</NavLink>
              </>
            )}
            <NavLink className={link} to="/directory"><i className="bi bi-building me-1" />Справочники</NavLink>
            {isAdmin && (
              <NavLink className={link} to="/audit"><i className="bi bi-shield-check me-1" />Аудит</NavLink>
            )}
          </nav>
        )}
        <div className="ms-auto d-flex align-items-center gap-2 order-2 order-xl-3">
          {user ? (
            <>
              <Link to="/profile" className="user-chip" title="Профиль">
                <Avatar user={user} />
                <span className="d-none d-xl-inline">
                  {user.full_name || user.email} <span className="role-text">· {ROLE_LABEL[user.role]}</span>
                </span>
              </Link>
              <button className="btn btn-soft btn-sm" onClick={onLogout} title="Выйти">
                <i className="bi bi-box-arrow-right m-0" />
              </button>
            </>
          ) : (
            <>
              <Link className="btn btn-soft btn-sm" to="/login">Войти</Link>
              <Link className="btn btn-primary btn-sm" to="/register">Регистрация</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
