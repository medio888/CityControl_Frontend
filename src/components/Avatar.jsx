import { initials } from '../utils/format'

export default function Avatar({ user, name, email, role, size }) {
  const n = name ?? user?.full_name
  const e = email ?? user?.email
  const r = role ?? user?.role
  const cls = ['avatar', r && r !== 'RESIDENT' ? 'staff' : '', size === 'lg' ? 'avatar-lg' : ''].join(' ')
  return <span className={cls}>{initials(n, e)}</span>
}
