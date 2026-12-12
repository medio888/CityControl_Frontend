// Один axios-клиент на всё приложение.
// Бэкенд CityControl использует JWT (SimpleJWT): заголовок Authorization: Bearer <access>.
// Когда access истекает (30 минут), клиент сам обновляет его через /auth/token/refresh/.
import axios from 'axios'

export const API_URL = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '')

const ACCESS = 'cc_access'
const REFRESH = 'cc_refresh'
const USER = 'cc_user'

export const session = {
  get access() {
    return localStorage.getItem(ACCESS)
  },
  get refresh() {
    return localStorage.getItem(REFRESH)
  },
  get user() {
    try {
      return JSON.parse(localStorage.getItem(USER))
    } catch {
      return null
    }
  },
  save({ access, refresh, user }) {
    if (access) localStorage.setItem(ACCESS, access)
    if (refresh) localStorage.setItem(REFRESH, refresh)
    if (user) localStorage.setItem(USER, JSON.stringify(user))
  },
  clear() {
    localStorage.removeItem(ACCESS)
    localStorage.removeItem(REFRESH)
    localStorage.removeItem(USER)
  },
}

const api = axios.create({ baseURL: API_URL })

api.interceptors.request.use((config) => {
  if (session.access) config.headers.Authorization = `Bearer ${session.access}`
  return config
})

let refreshing = null // общий промис: при нескольких 401 токен обновляется один раз

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const isAuthUrl = original?.url?.startsWith('/auth/')
    if (error.response?.status !== 401 || original?._retry || isAuthUrl || !session.refresh) {
      return Promise.reject(error)
    }
    original._retry = true
    try {
      refreshing ??= axios.post(`${API_URL}/auth/token/refresh/`, { refresh: session.refresh })
      const { data } = await refreshing
      session.save(data)
      return api(original)
    } catch (refreshError) {
      session.clear()
      window.dispatchEvent(new Event('cc:logout'))
      return Promise.reject(refreshError)
    } finally {
      refreshing = null
    }
  },
)

// Бэкенд отвечает по-английски. Самые частые сообщения переводим.
const RU = {
  'Invalid email/phone number or password.': 'Неверный email/телефон или пароль.',
  'Email address must be verified before login.': 'Сначала подтвердите email кодом из письма.',
  'A user with this email already exists.': 'Пользователь с таким email уже есть.',
  'A user with this phone number already exists.': 'Пользователь с таким телефоном уже есть.',
  'User with this email was not found.': 'Пользователь с таким email не найден.',
  'Email address is already verified.': 'Email уже подтверждён.',
  'Please wait before requesting another code.': 'Код можно запрашивать раз в минуту. Подождите немного.',
  'Verification code not found.': 'Код не найден. Запросите новый.',
  'Maximum verification attempts exceeded.': 'Слишком много попыток. Запросите новый код.',
  'Verification code has expired.': 'Срок действия кода истёк (5 минут). Запросите новый.',
  'Invalid verification code.': 'Неверный код.',
  'Coordinates are outside the supported city boundary (Bishkek).':
    'Координаты вне Бишкека. Широта 42.75–42.98, долгота 74.40–74.75.',
  'Residents cannot perform this status transition.': 'Житель не может так менять статус.',
  'Rejection reason is required when rejecting a report.': 'Чтобы отклонить обращение, укажите причину.',
  'Assignee must be a STAFF or ADMIN user.': 'Исполнителем может быть только сотрудник или администратор.',
  'Department not found.': 'Подразделение не найдено.',
  'Assignee user not found.': 'Исполнитель не найден.',
  'You can only comment on your own reports.': 'Комментировать можно только свои обращения.',
  'Residents cannot create internal comments.': 'Жители не могут писать внутренние комментарии.',
  'You cannot comment on this report.': 'У вас нет доступа к этому обращению.',
  'You can only modify or delete your own comments.': 'Менять и удалять можно только свои комментарии.',
  'You can only upload files to your own reports.': 'Загружать файлы можно только к своим обращениям.',
  'Residents cannot upload internal attachments.': 'Жители не могут загружать внутренние файлы.',
  'You cannot upload files to this report.': 'У вас нет доступа к этому обращению.',
  'File size exceeds the maximum allowed limit.': 'Файл больше 10 МБ.',
  'Uploaded file is not a valid image.': 'Файл не похож на изображение.',
  'Uploaded file is not a valid PDF document.': 'Файл не похож на PDF.',
  'Image content does not match its extension.': 'Содержимое картинки не совпадает с расширением.',
  'Token is invalid or expired': 'Сессия истекла. Войдите снова.',
  'Given token not valid for any token type': 'Сессия истекла. Войдите снова.',
  'This password is too short. It must contain at least 8 characters.': 'Пароль слишком короткий: минимум 8 символов.',
  'Ensure this field has at least 8 characters.': 'Минимум 8 символов.',
  'This field is required.': 'Обязательное поле.',
  'This field may not be blank.': 'Поле не может быть пустым.',
  'Enter a valid email address.': 'Введите корректный email.',
  'A valid integer is required.': 'Нужно целое число.',
  'A valid number is required.': 'Нужно число.',
}

function tr(msg) {
  const text = String(msg)
  if (RU[text]) return RU[text]
  const m = text.match(/^Transition from (\w+) to (\w+) is not allowed\.$/)
  if (m) return `Нельзя перевести обращение из статуса «${STATUS_LABEL[m[1]] || m[1]}» в «${STATUS_LABEL[m[2]] || m[2]}».`
  if (/^Unsupported file extension/.test(text)) return 'Можно загружать только JPG, PNG, WEBP или PDF.'
  // Django-валидатор уникальности: «user с таким email уже существует.»
  if (/^user с таким/i.test(text)) return text.replace(/^user/i, 'Пользователь')
  if (/^[a-z ]+ с таким/i.test(text)) return text.replace(/^[a-z ]+ с таким/i, 'Запись с таким')
  if (/^Поля .* должны производить массив с уникальными значениями/.test(text)) return 'Такая запись уже существует.'
  if (/already exists/.test(text)) return 'Такая запись уже существует (название или код заняты).'
  if (/^Invalid pk/.test(text)) return 'Выбранный объект не найден.'
  return text
}

// Статусы обращений (как в ReportStatus на бэкенде)
export const STATUS_LABEL = {
  NEW: 'Создано',
  UNDER_REVIEW: 'На проверке',
  NEEDS_INFO: 'Требуется уточнение',
  ASSIGNED: 'Назначено',
  IN_PROGRESS: 'В работе',
  RESOLVED: 'Выполнено',
  REJECTED: 'Отклонено',
  CLOSED: 'Закрыто',
}

const FIELD_LABEL = {
  email: 'Email',
  password: 'Пароль',
  phone_number: 'Телефон',
  full_name: 'Имя',
  code: 'Код',
  identifier: 'Логин',
  title: 'Заголовок',
  description: 'Описание',
  category: 'Категория',
  latitude: 'Широта',
  longitude: 'Долгота',
  coordinates: 'Координаты',
  name: 'Название',
  slug: 'Slug',
  file: 'Файл',
  body: 'Текст',
  status: 'Статус',
  organization: 'Организация',
  department: 'Подразделение',
  user: 'Пользователь',
  non_field_errors: '',
}

function flatten(value) {
  if (value == null) return []
  if (Array.isArray(value)) return value.flatMap(flatten)
  if (typeof value === 'object') return Object.values(value).flatMap(flatten)
  return [tr(value)]
}

// Превращает ошибку API в понятный текст
export function errorText(error) {
  if (!error?.response) return 'Сервер недоступен. Проверьте, что бэкенд запущен и адрес VITE_API_URL верный.'
  const { status, data } = error.response
  if (status === 404) return 'Не найдено или нет доступа.'
  if (status >= 500) return `Ошибка сервера (${status}). Попробуйте позже.`
  if (!data || typeof data !== 'object') return `Ошибка ${status}`
  if (data.error) return tr(data.error)
  if (data.detail) {
    if (status === 403 && /недостаточно прав|permission/i.test(flatten(data.detail).join(' '))) {
      return 'Недостаточно прав для этого действия.'
    }
    return flatten(data.detail).join(' ')
  }
  return Object.entries(data)
    .map(([key, val]) => {
      const label = FIELD_LABEL[key] ?? key
      const text = flatten(val).join(' ')
      return label ? `${label}: ${text}` : text
    })
    .join(' ')
}

// Ошибки по полям формы: { email: 'Такой email уже есть' }
export function fieldErrors(error) {
  const data = error?.response?.data
  if (!data || typeof data !== 'object' || data.detail || data.error) return {}
  return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, flatten(v).join(' ')]))
}

// Списки на бэкенде без пагинации, но на всякий случай понимаем и {results: []}
export function asList(data) {
  return Array.isArray(data) ? data : data?.results || []
}

export default api
