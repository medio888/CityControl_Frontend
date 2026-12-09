import { useAuth } from '../auth/AuthContext'
import Avatar from '../components/Avatar'
import { PageHead } from '../components/Feedback'
import { ROLE_LABEL } from '../utils/format'

export default function Profile() {
  const { user, logout } = useAuth()
  const rows = [
    ['envelope', 'Email', user.email],
    ['telephone', 'Телефон', user.phone_number || '—'],
    ['person-badge', 'Роль', ROLE_LABEL[user.role]],
    ['patch-check', 'Email подтверждён', user.is_email_verified ? 'Да' : 'Нет'],
  ]
  return (
    <>
      <PageHead title="Профиль" />
      <div className="cc-card cc-card-body" style={{ maxWidth: 640 }}>
        <div className="d-flex align-items-center gap-3 mb-4">
          <Avatar user={user} size="lg" />
          <div>
            <h2 className="h4 m-0">{user.full_name || 'Без имени'}</h2>
            <span className="text-muted">ID {user.id}</span>
          </div>
        </div>
        <ul className="info-list">
          {rows.map(([icon, label, value]) => (
            <li key={label}>
              <span className="info-icon"><i className={`bi bi-${icon}`} /></span>
              <div><small>{label}</small><span>{value}</span></div>
            </li>
          ))}
        </ul>
        <p className="small text-muted">
          Изменить профиль через API нельзя: на бэкенде нет такого эндпоинта. Роль сотрудника или администратора выдаёт администратор в Django-админке.
        </p>
        <button className="btn btn-soft" onClick={logout}><i className="bi bi-box-arrow-right" />Выйти</button>
      </div>
    </>
  )
}
