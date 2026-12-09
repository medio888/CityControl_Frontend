import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import api, { asList, errorText, STATUS_LABEL } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import Avatar from '../components/Avatar'
import { ErrorAlert, Loading, SuccessAlert } from '../components/Feedback'
import MapView from '../components/MapView'
import StatusBadge from '../components/StatusBadge'
import { RESIDENT_TRANSITIONS, ROLE_LABEL, TRANSITIONS, dotClass, formatDate, formatSize, timeAgo } from '../utils/format'

export default function ReportDetail() {
  const { id } = useParams()
  const { user, isStaff, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(location.state?.created ? 'Обращение отправлено. Мы уведомим вас о смене статуса.' : '')
  const uploadErrors = location.state?.uploadErrors || []

  const load = useCallback(() => {
    return api
      .get(`/reports/${id}/`)
      .then(({ data }) => setReport(data))
      .catch((err) => setError(errorText(err)))
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  if (!report && error) return <ErrorAlert>{error}</ErrorAlert>
  if (!report) return <Loading />

  const isAuthor = report.author === user.id
  const canEdit = isAuthor || isStaff
  const canDelete = isAuthor || isAdmin

  const onDelete = async () => {
    if (!window.confirm(`Удалить обращение ${report.public_number}? Это нельзя отменить.`)) return
    try {
      await api.delete(`/reports/${id}/`)
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorText(err))
    }
  }

  const onUpdated = (data, text) => {
    // в ответе /status/ и /assign/ история статусов бывает устаревшей (кэш на бэкенде),
    // поэтому сразу показываем ответ, а потом перечитываем обращение целиком
    setReport(data)
    setNotice(text)
    setError('')
    load()
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
        <Link to="/" className="btn btn-soft btn-sm"><i className="bi bi-arrow-left" />К списку</Link>
        <span className="num ms-1">{report.public_number}</span>
        <StatusBadge status={report.status} />
        {report.is_overdue && <span className="status st-rejected"><i className="bi bi-alarm" />Просрочено</span>}
      </div>
      <div className="page-head">
        <div>
          <h1>{report.title}</h1>
          <p>{report.category_name} · создано {formatDate(report.created_at)}</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {canEdit && <Link to={`/reports/${id}/edit`} className="btn btn-soft"><i className="bi bi-pencil" />Изменить</Link>}
          {canDelete && <button className="btn btn-outline-danger" onClick={onDelete}><i className="bi bi-trash" />Удалить</button>}
        </div>
      </div>

      <SuccessAlert>{notice}</SuccessAlert>
      <ErrorAlert>{error}</ErrorAlert>
      {uploadErrors.length > 0 && <ErrorAlert>Не все файлы загрузились: {uploadErrors.join('; ')}</ErrorAlert>}

      <div className="row g-4">
        <div className="col-lg-8 d-grid gap-4">
          <div className="cc-card cc-card-body">
            <h2 className="section-title"><i className="bi bi-card-text" />Описание</h2>
            <p className="description mb-0">{report.description}</p>
            {report.rejection_reason && (
              <div className="alert alert-danger mt-3 mb-0"><b>Причина отклонения:</b> {report.rejection_reason}</div>
            )}
            {report.resolution_note && (
              <div className="alert alert-success mt-3 mb-0"><b>Что сделано:</b> {report.resolution_note}</div>
            )}
          </div>
          <div className="cc-card cc-card-body">
            <h2 className="section-title"><i className="bi bi-map" />На карте</h2>
            <MapView lat={report.latitude} lon={report.longitude} address={report.address} />
          </div>
          <Attachments reportId={report.id} />
          <Comments report={report} />
        </div>
        <div className="col-lg-4">
          <div className="sidebar d-grid gap-4">
            <InfoCard report={report} />
            <StatusCard report={report} onUpdated={onUpdated} />
            {isStaff && <AssignCard report={report} onUpdated={onUpdated} />}
            <History report={report} />
            {isStaff && <AssignmentLog reportId={report.id} key={report.updated_at} />}
          </div>
        </div>
      </div>
    </>
  )
}

function InfoCard({ report }) {
  const rows = [
    ['tag', 'Категория', report.category_name],
    ['building', 'Подразделение', report.department_name || 'Не назначено'],
    ['person-gear', 'Исполнитель', report.assignee_email || 'Не назначен'],
    ['person', 'Автор', report.author_email],
    ['geo-alt', 'Адрес', report.address || `${report.latitude}, ${report.longitude}`],
    ['hourglass-split', 'Срок', report.due_at ? `${formatDate(report.due_at)} (${timeAgo(report.due_at)})` : '—'],
  ]
  if (report.resolved_at) rows.push(['check2-circle', 'Выполнено', formatDate(report.resolved_at)])
  if (report.closed_at) rows.push(['archive', 'Закрыто', formatDate(report.closed_at)])
  return (
    <div className="cc-card cc-card-body">
      <ul className="info-list mb-0">
        {rows.map(([icon, label, value]) => (
          <li key={label}>
            <span className="info-icon"><i className={`bi bi-${icon}`} /></span>
            <div className="text-break">
              <small>{label}</small>
              <span className={label === 'Срок' && report.is_overdue ? 'overdue' : ''}>{value}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function StatusCard({ report, onUpdated }) {
  const { isResident } = useAuth()
  const options = (isResident ? RESIDENT_TRANSITIONS : TRANSITIONS)[report.status] || []
  const [next, setNext] = useState('')
  const [comment, setComment] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!options.length) {
    if (!isResident) return null
    return (
      <div className="cc-card cc-card-body small text-muted">
        <i className="bi bi-info-circle me-1" />
        {report.status === 'CLOSED'
          ? 'Обращение закрыто.'
          : 'Сейчас обращение в работе у города. Вы сможете ответить, если попросят уточнение, или закрыть его после выполнения.'}
      </div>
    )
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const body = { status: next, comment }
    if (next === 'REJECTED') body.rejection_reason = reason
    if (next === 'RESOLVED') body.resolution_note = reason
    try {
      const { data } = await api.post(`/reports/${report.id}/status/`, body)
      setNext('')
      setComment('')
      setReason('')
      onUpdated(data, `Статус изменён: ${STATUS_LABEL[data.status]}.`)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const residentLabel = { UNDER_REVIEW: 'Уточнение дано, вернуть на проверку', CLOSED: 'Подтвердить и закрыть' }

  return (
    <form className="cc-card cc-card-body" onSubmit={submit}>
      <h2 className="section-title"><i className="bi bi-arrow-repeat" />Сменить статус</h2>
      <ErrorAlert>{error}</ErrorAlert>
      <div className="d-grid gap-2 mb-3">
        {options.map((s) => (
          <label key={s} className={`chip justify-content-start${next === s ? ' active' : ''}`} style={{ cursor: 'pointer' }}>
            <input type="radio" name="status" className="d-none" value={s} checked={next === s} onChange={() => setNext(s)} />
            <i className="bi bi-arrow-right-short" />
            {isResident ? residentLabel[s] : STATUS_LABEL[s]}
          </label>
        ))}
      </div>
      {next === 'REJECTED' && (
        <textarea className="form-control mb-2" rows={2} required placeholder="Причина отклонения (обязательно)" value={reason} onChange={(e) => setReason(e.target.value)} />
      )}
      {next === 'RESOLVED' && (
        <textarea className="form-control mb-2" rows={2} placeholder="Что сделано" value={reason} onChange={(e) => setReason(e.target.value)} />
      )}
      {next && (
        <>
          <textarea className="form-control mb-3" rows={2} placeholder="Комментарий (необязательно)" value={comment} onChange={(e) => setComment(e.target.value)} />
          <button className="btn btn-primary w-100" disabled={busy}>
            {busy && <span className="spinner-border spinner-border-sm me-2" />}Применить
          </button>
        </>
      )}
    </form>
  )
}

function AssignCard({ report, onUpdated }) {
  const { user } = useAuth()
  const [departments, setDepartments] = useState([])
  const [members, setMembers] = useState([])
  const [department, setDepartment] = useState(report.department ? String(report.department) : '')
  const [assignee, setAssignee] = useState(report.assignee ? String(report.assignee) : '')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/departments/').then(({ data }) => setDepartments(asList(data))).catch(() => {})
    api.get('/memberships/').then(({ data }) => setMembers(asList(data))).catch(() => {})
  }, [])

  // список пользователей на бэкенде нет, поэтому исполнителей берём из сотрудников подразделений
  const people = useMemo(() => {
    const map = new Map()
    for (const m of members) {
      if (department && String(m.department) !== department) continue
      if (!map.has(m.user)) map.set(m.user, { id: m.user, label: `${m.user_full_name || m.user_email} · ${m.department_name}` })
    }
    if (!map.has(user.id)) map.set(user.id, { id: user.id, label: `Я (${user.email})` })
    if (report.assignee && !map.has(report.assignee)) map.set(report.assignee, { id: report.assignee, label: report.assignee_email })
    return [...map.values()]
  }, [members, department, user, report.assignee, report.assignee_email])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const body = { note }
      if (department) body.department = Number(department)
      if (assignee) body.assignee = Number(assignee)
      const { data } = await api.post(`/reports/${report.id}/assign/`, body)
      setNote('')
      onUpdated(data, 'Назначение сохранено.')
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  if (report.status === 'CLOSED') return null

  return (
    <form className="cc-card cc-card-body d-grid gap-2" onSubmit={submit}>
      <h2 className="section-title mb-1"><i className="bi bi-person-check" />Назначить</h2>
      <ErrorAlert>{error}</ErrorAlert>
      <select className="form-select" value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Подразделение">
        <option value="">Подразделение не менять</option>
        {departments.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.organization_name}</option>)}
      </select>
      <select className="form-select" value={assignee} onChange={(e) => setAssignee(e.target.value)} aria-label="Исполнитель">
        <option value="">Исполнителя не менять</option>
        {people.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
      </select>
      <input className="form-control" placeholder="Заметка (необязательно)" value={note} onChange={(e) => setNote(e.target.value)} />
      <small className="text-muted">Новые обращения и обращения на проверке после назначения получат статус «Назначено».</small>
      <button className="btn btn-accent" disabled={busy || (!department && !assignee)}>
        {busy && <span className="spinner-border spinner-border-sm me-2" />}
        <i className="bi bi-send-check" />Назначить
      </button>
    </form>
  )
}

function History({ report }) {
  const items = report.status_history || []
  return (
    <div className="cc-card cc-card-body">
      <h2 className="section-title"><i className="bi bi-clock-history" />История статусов</h2>
      <ul className="timeline">
        {[...items].reverse().map((h) => (
          <li key={h.id} className={dotClass(h.to_status)}>
            <div className="fw-bold">{STATUS_LABEL[h.to_status] || h.to_status}</div>
            {h.comment && <div className="small">{h.comment}</div>}
            <small>{h.changed_by_email || 'система'} · {formatDate(h.created_at)}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

function AssignmentLog({ reportId }) {
  const [items, setItems] = useState(null)
  useEffect(() => {
    api.get('/assignments/', { params: { report: reportId } }).then(({ data }) => setItems(asList(data))).catch(() => setItems([]))
  }, [reportId])
  if (!items?.length) return null
  return (
    <div className="cc-card cc-card-body">
      <h2 className="section-title"><i className="bi bi-arrow-left-right" />Назначения</h2>
      <ul className="timeline">
        {items.map((a) => (
          <li key={a.id}>
            <div className="fw-bold">{a.department_name || 'Без подразделения'}</div>
            <div className="small">Исполнитель: {a.assignee_email || '—'}</div>
            {a.note && <div className="small">{a.note}</div>}
            <small>{a.assigned_by_email} · {formatDate(a.created_at)}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Attachments({ reportId }) {
  const { isStaff } = useAuth()
  const [items, setItems] = useState(null)
  const [file, setFile] = useState(null)
  const [internal, setInternal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [inputKey, setInputKey] = useState(0)

  const load = useCallback(() => {
    api.get('/attachments/', { params: { report: reportId } }).then(({ data }) => setItems(asList(data))).catch((err) => setError(errorText(err)))
  }, [reportId])

  useEffect(() => {
    load()
  }, [load])

  const upload = async (e) => {
    e.preventDefault()
    if (!file) return
    setBusy(true)
    setError('')
    const body = new FormData()
    body.append('report', reportId)
    body.append('file', file)
    if (isStaff) body.append('is_internal', internal ? 'true' : 'false')
    try {
      await api.post('/attachments/', body)
      setFile(null)
      setInputKey((k) => k + 1)
      load()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cc-card cc-card-body">
      <h2 className="section-title"><i className="bi bi-paperclip" />Фото и файлы {items?.length ? <span className="text-muted fw-semibold">· {items.length}</span> : null}</h2>
      <ErrorAlert>{error}</ErrorAlert>
      {items === null && <Loading />}
      {items?.length === 0 && <p className="text-muted">Файлов пока нет.</p>}
      {items?.length > 0 && (
        <div className="files mb-3">
          {items.map((a) => (
            <a key={a.id} href={a.file} target="_blank" rel="noreferrer" className="file-tile" title={a.original_name}>
              <div className="preview">
                {a.content_type?.startsWith('image/') ? <img src={a.file} alt={a.original_name} loading="lazy" /> : <i className="bi bi-file-earmark-pdf" />}
              </div>
              <div className="cap">
                {a.is_internal && <i className="bi bi-lock-fill text-warning me-1" title="Внутренний" />}
                {a.original_name}
                <div className="text-muted">{formatSize(a.size_bytes)} · {a.uploaded_by_email}</div>
              </div>
            </a>
          ))}
        </div>
      )}
      <form onSubmit={upload} className="d-flex flex-wrap gap-2 align-items-center">
        <input key={inputKey} type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" className="form-control" style={{ maxWidth: 360 }}
          onChange={(e) => setFile(e.target.files[0] || null)} aria-label="Файл" />
        {isStaff && (
          <div className="form-check m-0">
            <input id="att-internal" type="checkbox" className="form-check-input" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
            <label htmlFor="att-internal" className="form-check-label">Внутренний</label>
          </div>
        )}
        <button className="btn btn-soft" disabled={!file || busy}>
          {busy ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-upload" />}Загрузить
        </button>
      </form>
    </div>
  )
}

function Comments({ report }) {
  const { user, isStaff, isAdmin } = useAuth()
  const [items, setItems] = useState(null)
  const [body, setBody] = useState('')
  const [internal, setInternal] = useState(false)
  const [editing, setEditing] = useState(null) // { id, body }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api.get('/comments/', { params: { report: report.id } }).then(({ data }) => setItems(asList(data))).catch((err) => setError(errorText(err)))
  }, [report.id])

  useEffect(() => {
    load()
  }, [load])

  const send = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.post('/comments/', { report: report.id, body, is_internal: isStaff && internal })
      setBody('')
      setInternal(false)
      load()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    try {
      await api.patch(`/comments/${editing.id}/`, { body: editing.body })
      setEditing(null)
      load()
    } catch (err) {
      setError(errorText(err))
    }
  }

  const remove = async (c) => {
    if (!window.confirm('Удалить комментарий?')) return
    try {
      await api.delete(`/comments/${c.id}/`)
      load()
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <div className="cc-card cc-card-body">
      <h2 className="section-title"><i className="bi bi-chat-dots" />Комментарии {items?.length ? <span className="text-muted fw-semibold">· {items.length}</span> : null}</h2>
      <ErrorAlert>{error}</ErrorAlert>
      {items === null && <Loading />}
      {items?.length === 0 && <p className="text-muted">Комментариев пока нет.</p>}
      {items?.map((c) => {
        const mine = c.author === user.id
        return (
          <div key={c.id} className={`comment${c.is_internal ? ' internal' : ''}`}>
            <Avatar email={c.author_email} role={c.author_role} />
            <div className="bubble">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <b className="small">{mine ? 'Вы' : c.author_email}</b>
                <span className="small text-muted">{ROLE_LABEL[c.author_role]} · {timeAgo(c.created_at)}</span>
                {c.is_internal && <span className="pill pill-accent"><i className="bi bi-lock-fill" />внутренний</span>}
                {(mine || isAdmin) && editing?.id !== c.id && (
                  <span className="ms-auto d-flex gap-1">
                    <button className="btn btn-link btn-sm p-0 text-muted" onClick={() => setEditing({ id: c.id, body: c.body })} title="Изменить"><i className="bi bi-pencil" /></button>
                    <button className="btn btn-link btn-sm p-0 text-danger" onClick={() => remove(c)} title="Удалить"><i className="bi bi-trash" /></button>
                  </span>
                )}
              </div>
              {editing?.id === c.id ? (
                <div className="mt-2">
                  <textarea className="form-control mb-2" rows={2} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} />
                  <button className="btn btn-primary btn-sm me-2" onClick={save} disabled={!editing.body.trim()}>Сохранить</button>
                  <button className="btn btn-soft btn-sm" onClick={() => setEditing(null)}>Отмена</button>
                </div>
              ) : (
                <p>{c.body}</p>
              )}
            </div>
          </div>
        )
      })}
      <form onSubmit={send} className="mt-3">
        <textarea className="form-control mb-2" rows={2} required placeholder="Написать комментарий…" value={body} onChange={(e) => setBody(e.target.value)} />
        <div className="d-flex align-items-center gap-3">
          {isStaff && (
            <div className="form-check m-0">
              <input id="c-internal" type="checkbox" className="form-check-input" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
              <label htmlFor="c-internal" className="form-check-label">Внутренний (житель не увидит)</label>
            </div>
          )}
          <button className="btn btn-primary ms-auto" disabled={busy || !body.trim()}>
            {busy ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-send" />}Отправить
          </button>
        </div>
      </form>
    </div>
  )
}
