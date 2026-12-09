// Форматирование дат, размеров, ролей и т. п.
export const ROLE_LABEL = {
  RESIDENT: 'Житель',
  STAFF: 'Сотрудник',
  ADMIN: 'Администратор',
}

export const STATUS_STYLE = {
  NEW: { icon: 'stars', cls: 'st-new' },
  UNDER_REVIEW: { icon: 'search', cls: 'st-review' },
  NEEDS_INFO: { icon: 'question-circle', cls: 'st-info' },
  ASSIGNED: { icon: 'person-check', cls: 'st-assigned' },
  IN_PROGRESS: { icon: 'tools', cls: 'st-progress' },
  RESOLVED: { icon: 'check2-circle', cls: 'st-resolved' },
  REJECTED: { icon: 'x-circle', cls: 'st-rejected' },
  CLOSED: { icon: 'archive', cls: 'st-closed' },
}

// Переходы статусов — копия ALLOWED_TRANSITIONS из apps/reports/services/workflow.py
export const TRANSITIONS = {
  NEW: ['UNDER_REVIEW', 'ASSIGNED', 'REJECTED'],
  UNDER_REVIEW: ['NEEDS_INFO', 'ASSIGNED', 'IN_PROGRESS', 'REJECTED'],
  NEEDS_INFO: ['UNDER_REVIEW', 'ASSIGNED', 'REJECTED', 'CLOSED'],
  ASSIGNED: ['IN_PROGRESS', 'UNDER_REVIEW', 'REJECTED'],
  IN_PROGRESS: ['RESOLVED', 'NEEDS_INFO', 'REJECTED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  REJECTED: ['CLOSED'],
  CLOSED: [],
}

// Житель может только: «Требуется уточнение» → «На проверке» и «Выполнено» → «Закрыто»
export const RESIDENT_TRANSITIONS = {
  NEEDS_INFO: ['UNDER_REVIEW'],
  RESOLVED: ['CLOSED'],
}

export const ACTIVE_STATUSES = ['NEW', 'UNDER_REVIEW', 'NEEDS_INFO', 'ASSIGNED', 'IN_PROGRESS']

// Границы Бишкека из validate_bishkek_coordinates
export const BISHKEK = { minLat: 42.75, maxLat: 42.98, minLon: 74.4, maxLon: 74.75, center: [42.8746, 74.5698] }

export function formatDate(value, withTime = true) {
  if (!value) return '—'
  return new Date(value).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function timeAgo(value) {
  if (!value) return ''
  const diff = (Date.now() - new Date(value).getTime()) / 1000
  const future = diff < 0
  const s = Math.abs(diff)
  let text
  if (s < 60) text = 'меньше минуты'
  else if (s < 3600) text = `${Math.round(s / 60)} мин`
  else if (s < 86400) text = `${Math.round(s / 3600)} ч`
  else text = `${Math.round(s / 86400)} дн`
  return future ? `через ${text}` : `${text} назад`
}

export function formatSize(bytes) {
  if (bytes == null) return ''
  if (bytes < 1024) return `${bytes} Б`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`
  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`
}

export function initials(name, email) {
  const src = (name || email || '?').trim()
  const parts = src.split(/\s+/)
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : src.slice(0, 2)).toUpperCase()
}

export function plural(n, one, few, many) {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}

// Класс цвета полоски/точки для статуса: st-new → dot-new
export function dotClass(status) {
  return (STATUS_STYLE[status]?.cls || 'st-closed').replace('st-', 'dot-')
}
