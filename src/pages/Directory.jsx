// Справочники: организации, подразделения, категории, сотрудники подразделений.
// Смотреть могут все вошедшие, создавать/менять/удалять — только администратор.
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api, { asList, errorText, fieldErrors } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Empty, ErrorAlert, Loading, PageHead } from '../components/Feedback'

const TABS = {
  organizations: {
    label: 'Организации',
    icon: 'building',
    url: '/organizations/',
    columns: [
      ['name', 'Название'],
      ['code', 'Код'],
      ['description', 'Описание'],
      ['is_active', 'Активна'],
    ],
    fields: [
      { key: 'name', label: 'Название', required: true },
      { key: 'code', label: 'Код', required: true },
      { key: 'description', label: 'Описание', type: 'textarea' },
      { key: 'is_active', label: 'Активна', type: 'checkbox', default: true },
    ],
  },
  departments: {
    label: 'Подразделения',
    icon: 'diagram-3',
    url: '/departments/',
    columns: [
      ['name', 'Название'],
      ['organization_name', 'Организация'],
      ['code', 'Код'],
      ['is_active', 'Активно'],
    ],
    fields: [
      { key: 'organization', label: 'Организация', type: 'select', source: '/organizations/', option: (o) => o.name, required: true },
      { key: 'name', label: 'Название', required: true },
      { key: 'code', label: 'Код', required: true },
      { key: 'description', label: 'Описание', type: 'textarea' },
      { key: 'is_active', label: 'Активно', type: 'checkbox', default: true },
    ],
  },
  categories: {
    label: 'Категории',
    icon: 'tags',
    url: '/categories/',
    columns: [
      ['name', 'Название'],
      ['slug', 'Slug'],
      ['default_department_name', 'Подразделение по умолчанию'],
      ['sla_hours', 'Срок, ч'],
      ['is_active', 'Активна'],
    ],
    fields: [
      { key: 'name', label: 'Название', required: true },
      { key: 'slug', label: 'Slug (латиница, через дефис)', required: true },
      { key: 'description', label: 'Описание', type: 'textarea' },
      { key: 'default_department', label: 'Подразделение по умолчанию', type: 'select', source: '/departments/', option: (d) => `${d.name} · ${d.organization_name}` },
      { key: 'sla_hours', label: 'Срок исполнения, часов', type: 'number', default: 72, required: true },
      { key: 'is_active', label: 'Активна', type: 'checkbox', default: true },
    ],
  },
  memberships: {
    label: 'Сотрудники',
    icon: 'people',
    url: '/memberships/',
    columns: [
      ['user_full_name', 'Сотрудник'],
      ['user_email', 'Email'],
      ['department_name', 'Подразделение'],
      ['position', 'Должность'],
      ['is_head', 'Руководитель'],
    ],
    fields: [
      { key: 'user', label: 'ID пользователя', type: 'number', required: true, hint: 'Списка пользователей в API нет: ID видно в Django-админке. У пользователя должна быть роль «Сотрудник».' },
      { key: 'department', label: 'Подразделение', type: 'select', source: '/departments/', option: (d) => `${d.name} · ${d.organization_name}`, required: true },
      { key: 'position', label: 'Должность' },
      { key: 'is_head', label: 'Руководитель подразделения', type: 'checkbox', default: false },
    ],
  },
}

export default function Directory() {
  const [params, setParams] = useSearchParams()
  const tab = TABS[params.get('tab')] ? params.get('tab') : 'organizations'
  return (
    <>
      <PageHead title="Справочники" subtitle="Организации города, их подразделения, сотрудники и категории проблем" />
      <ul className="nav tab-pills gap-1 mb-4 flex-nowrap overflow-auto">
        {Object.entries(TABS).map(([key, t]) => (
          <li className="nav-item" key={key}>
            <button className={`nav-link text-nowrap${tab === key ? ' active' : ''}`} onClick={() => setParams({ tab: key })}>
              <i className={`bi bi-${t.icon} me-1`} />{t.label}
            </button>
          </li>
        ))}
      </ul>
      <CrudTable key={tab} config={TABS[tab]} />
    </>
  )
}

function CrudTable({ config }) {
  const { isAdmin } = useAuth()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null) // null — закрыто, {} — новая запись, {...} — редактирование

  const load = useCallback(() => {
    api.get(config.url).then(({ data }) => setItems(asList(data))).catch((err) => setError(errorText(err)))
  }, [config.url])

  useEffect(() => {
    load()
  }, [load])

  const remove = async (item) => {
    if (!window.confirm(`Удалить «${item.name || item.user_email}»?`)) return
    try {
      await api.delete(`${config.url}${item.id}/`)
      setError('')
      load()
    } catch (err) {
      // бэкенд отвечает 500, если на запись ссылаются обращения (on_delete=PROTECT)
      setError(err.response?.status >= 500 ? 'Не удалось удалить: запись используется (например, в обращениях). Сделайте её неактивной.' : errorText(err))
    }
  }

  const cell = (value) => {
    if (value === true) return <i className="bi bi-check-circle-fill text-success" />
    if (value === false) return <i className="bi bi-dash-circle text-muted" />
    return value || <span className="text-muted">—</span>
  }

  return (
    <>
      <ErrorAlert>{error}</ErrorAlert>
      {isAdmin && (
        <div className="mb-3">
          <button className="btn btn-primary" onClick={() => setEditing({})}><i className="bi bi-plus-lg" />Добавить</button>
        </div>
      )}
      {editing && <EditForm config={config} item={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
      {items === null && !error && <Loading />}
      {items?.length === 0 && <Empty icon={config.icon}><p className="m-0">Пока пусто.</p></Empty>}
      {items?.length > 0 && (
        <div className="cc-card table-card">
          <div className="table-responsive">
            <table className="table cc-table align-middle">
              <thead>
                <tr>
                  {config.columns.map(([k, label]) => <th key={k}>{label}</th>)}
                  {isAdmin && <th />}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    {config.columns.map(([k]) => <td key={k} className={k === 'description' ? 'text-muted small' : ''}>{cell(item[k])}</td>)}
                    {isAdmin && (
                      <td className="text-end text-nowrap">
                        <button className="btn btn-soft btn-sm me-1" onClick={() => setEditing(item)} title="Изменить"><i className="bi bi-pencil m-0" /></button>
                        <button className="btn btn-outline-danger btn-sm" onClick={() => remove(item)} title="Удалить"><i className="bi bi-trash m-0" /></button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}

function EditForm({ config, item, onClose, onSaved }) {
  const isNew = !item.id
  const [form, setForm] = useState(() =>
    Object.fromEntries(config.fields.map((f) => [f.key, item[f.key] ?? f.default ?? (f.type === 'checkbox' ? false : '')])),
  )
  const [options, setOptions] = useState({})
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    for (const f of config.fields.filter((x) => x.source)) {
      api.get(f.source).then(({ data }) => setOptions((o) => ({ ...o, [f.key]: asList(data) }))).catch(() => {})
    }
  }, [config.fields])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setErrors({})
    const payload = { ...form }
    for (const f of config.fields) {
      if ((f.type === 'select' || f.type === 'number') && payload[f.key] !== '') payload[f.key] = Number(payload[f.key])
      if (f.type === 'select' && payload[f.key] === '') payload[f.key] = null
    }
    try {
      if (isNew) await api.post(config.url, payload)
      else await api.patch(`${config.url}${item.id}/`, payload)
      onSaved()
    } catch (err) {
      const fe = fieldErrors(err)
      setErrors(fe)
      setError(Object.keys(fe).some((k) => form[k] !== undefined) ? '' : errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="cc-card cc-card-body mb-4" onSubmit={submit}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="section-title m-0"><i className={`bi bi-${isNew ? 'plus-circle' : 'pencil'}`} />{isNew ? 'Новая запись' : 'Редактирование'}</h2>
        <button type="button" className="btn-close" onClick={onClose} aria-label="Закрыть" />
      </div>
      <ErrorAlert>{error}</ErrorAlert>
      <div className="row g-3">
        {config.fields.map((f) => {
          const invalid = errors[f.key] ? ' is-invalid' : ''
          const id = `f-${f.key}`
          if (f.type === 'checkbox') {
            return (
              <div className="col-md-6 d-flex align-items-end" key={f.key}>
                <div className="form-check form-switch">
                  <input id={id} type="checkbox" className="form-check-input" checked={Boolean(form[f.key])} onChange={(e) => setForm({ ...form, [f.key]: e.target.checked })} />
                  <label htmlFor={id} className="form-check-label fw-semibold">{f.label}</label>
                </div>
              </div>
            )
          }
          return (
            <div className={f.type === 'textarea' ? 'col-12' : 'col-md-6'} key={f.key}>
              <label className="form-label" htmlFor={id}>{f.label}</label>
              {f.type === 'textarea' ? (
                <textarea id={id} rows={2} className={`form-control${invalid}`} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              ) : f.type === 'select' ? (
                <select id={id} className={`form-select${invalid}`} required={f.required} value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>
                  <option value="">{f.required ? 'Выберите…' : 'Не указано'}</option>
                  {(options[f.key] || []).map((o) => <option key={o.id} value={o.id}>{f.option(o)}</option>)}
                </select>
              ) : (
                <input id={id} type={f.type || 'text'} min={f.type === 'number' ? 0 : undefined} className={`form-control${invalid}`} required={f.required}
                  value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              )}
              {errors[f.key] && <div className="invalid-feedback">{errors[f.key]}</div>}
              {f.hint && <small className="text-muted">{f.hint}</small>}
            </div>
          )
        })}
      </div>
      {errors.non_field_errors && <div className="text-danger small mt-2">{errors.non_field_errors}</div>}
      <div className="d-flex gap-2 mt-4">
        <button className="btn btn-primary" disabled={busy}>
          {busy && <span className="spinner-border spinner-border-sm me-2" />}Сохранить
        </button>
        <button type="button" className="btn btn-soft" onClick={onClose}>Отмена</button>
      </div>
    </form>
  )
}
