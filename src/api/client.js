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
  if (session.access) {
    config.headers.Authorization = `Bearer ${session.access}`
  }

  return config
})

let refreshing = null

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const isAuthUrl = original?.url?.startsWith('/auth/')

    if (
      error.response?.status !== 401 ||
      original?._retry ||
      isAuthUrl ||
      !session.refresh
    ) {
      return Promise.reject(error)
    }

    original._retry = true

    try {
      refreshing ??= axios.post(
        `${API_URL}/auth/token/refresh/`,
        { refresh: session.refresh },
      )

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

const RU = {
  'Invalid email/phone number or password.':
    'Неверный email, номер телефона или пароль.',

  'Email address must be verified before login.':
    'Сначала подтвердите email с помощью кода из письма.',

  'A user with this email already exists.':
    'Пользователь с таким email уже существует.',

  'A user with this phone number already exists.':
    'Пользователь с таким номером телефона уже существует.',

  'User with this email was not found.':
    'Пользователь с таким email не найден.',

  'Email address is already verified.':
    'Email уже подтверждён.',

  'Please wait before requesting another code.':
    'Подождите немного перед повторным запросом кода.',

  'Verification code not found.':
    'Код не найден. Запросите новый.',

  'Maximum verification attempts exceeded.':
    'Превышено количество попыток. Запросите новый код.',

  'Verification code has expired.':
    'Срок действия кода истёк. Запросите новый.',

  'Invalid verification code.':
    'Неверный код подтверждения.',

  'Coordinates are outside the supported city boundary (Bishkek).':
    'Координаты находятся за пределами поддерживаемой территории Бишкека.',

  'Residents cannot perform this status transition.':
    'Житель не может самостоятельно изменить этот статус.',

  'Rejection reason is required when rejecting a report.':
    'Чтобы отклонить обращение, укажите причину.',

  'Assignee must be a STAFF or ADMIN user.':
    'Исполнителем может быть только сотрудник или администратор.',

  'Department not found.':
    'Подразделение не найдено.',

  'Assignee user not found.':
    'Исполнитель не найден.',

  'You can only comment on your own reports.':
    'Комментировать можно только свои обращения.',

  'Residents cannot create internal comments.':
    'Жители не могут создавать внутренние комментарии.',

  'You cannot comment on this report.':
    'У вас нет доступа к комментированию этого обращения.',

  'You can only modify or delete your own comments.':
    'Изменять и удалять можно только свои комментарии.',

  'You can only upload files to your own reports.':
    'Загружать файлы можно только к своим обращениям.',

  'Residents cannot upload internal attachments.':
    'Жители не могут загружать внутренние файлы.',

  'You cannot upload files to this report.':
    'У вас нет доступа к загрузке файлов в это обращение.',

  'File size exceeds the maximum allowed limit.':
    'Размер файла превышает допустимый лимит.',

  'Uploaded file is not a valid image.':
    'Загруженный файл не является корректным изображением.',

  'Uploaded file is not a valid PDF document.':
    'Загруженный файл не является корректным PDF-документом.',

  'Image content does not match its extension.':
    'Формат изображения не соответствует расширению файла.',

  'Token is invalid or expired':
    'Сессия истекла. Войдите снова.',

  'Given token not valid for any token type':
    'Сессия истекла. Войдите снова.',

  'This password is too short. It must contain at least 8 characters.':
    'Пароль слишком короткий. Минимум 8 символов.',

  'Ensure this field has at least 8 characters.':
    'Минимум 8 символов.',

  'This field is required.':
    'Обязательное поле.',

  'This field may not be blank.':
    'Поле не может быть пустым.',

  'Enter a valid email address.':
    'Введите корректный email.',

  'A valid integer is required.':
    'Введите целое число.',

  'A valid number is required.':
    'Введите число.',
}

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

function tr(msg) {
  const text = String(msg)

  if (RU[text]) return RU[text]

  const transition = text.match(
    /^Transition from (\w+) to (\w+) is not allowed\.$/,
  )

  if (transition) {
    const from = STATUS_LABEL[transition[1]] || transition[1]
    const to = STATUS_LABEL[transition[2]] || transition[2]

    return `Нельзя перевести обращение из статуса «${from}» в «${to}».`
  }

  if (/^Unsupported file extension/i.test(text)) {
    return 'Можно загружать только JPG, PNG, WEBP или PDF.'
  }

  if (/already exists/i.test(text)) {
    return 'Такая запись уже существует. Возможно, это название или код уже заняты.'
  }

  if (/^Invalid pk/i.test(text)) {
    return 'Выбранный объект не найден.'
  }

  return text
}

function flatten(value) {
  if (value == null) return []

  if (Array.isArray(value)) {
    return value.flatMap(flatten)
  }

  if (typeof value === 'object') {
    return Object.values(value).flatMap(flatten)
  }

  return [tr(value)]
}

export function errorText(error) {
  if (!error?.response) {
    return 'Сервер недоступен. Проверьте подключение к интернету и адрес API.'
  }

  const { status, data } = error.response

  if (status === 404) {
    return 'Ресурс не найден или у вас нет доступа.'
  }

  if (status >= 500) {
    return `Ошибка сервера (${status}). Попробуйте позже.`
  }

  if (!data || typeof data !== 'object') {
    return `Произошла ошибка (${status}).`
  }

  if (data.error) {
    return tr(data.error)
  }

  if (data.detail) {
    const message = flatten(data.detail).join(' ')

    if (
      status === 403 &&
      /insufficient permissions|permission denied|недостаточно прав/i.test(message)
    ) {
      return 'Недостаточно прав для выполнения этого действия.'
    }

    return message
  }

  return Object.entries(data)
    .map(([key, value]) => {
      const label = FIELD_LABEL[key] ?? key
      const message = flatten(value).join(' ')

      return label ? `${label}: ${message}` : message
    })
    .filter(Boolean)
    .join(' ')
}

export function fieldErrors(error) {
  const data = error?.response?.data

  if (!data || typeof data !== 'object' || data.detail || data.error) {
    return {}
  }

  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      flatten(value).join(' '),
    ]),
  )
}

export function asList(data) {
  return Array.isArray(data) ? data : data?.results || []
}

export default api
