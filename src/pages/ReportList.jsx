import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { asList, errorText, STATUS_LABEL } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Empty, ErrorAlert, Loading, PageHead } from '../components/Feedback'
import StatusBadge from '../components/StatusBadge'
import { ACTIVE_STATUSES, dotClass, formatDate, plural, timeAgo } from '../utils/format'

export default function ReportList() {
  const { user, isStaff, isResident } = useAuth()
  const [params, setParams] = useSearchParams()
  const [reports, setReports] = useState(null)
  const [categories, setCategories] = useState([])
  const [departments, setDepartments] = useState([])
  const [error, setError] = useState('')

  const status = params.get('status') || ''
  const category = params.get('category') || ''
  const department = params.get('department') || ''
  const mine = params.get('mine') === '1'
  const q = params.get('q') || ''

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  useEffect(() => {
    api.get('/categories/').then(({ data }) => setCategories(asList(data))).catch(() => {})
    if (isStaff) api.get('/departments/').then(({ data }) => setDepartments(asList(data))).catch(() => {})
  }, [isStaff])

  // фильтры category / department / assignee поддерживает сам API (django-filter)
  useEffect(() => {
    let alive = true
    const query = {}
    if (category) query.category = category
    if (department) query.department = department
    if (mine) query.assignee = user.id
    api
      .get('/reports/', { params: query })
      .then(({ data }) => {
        if (!alive) return
        setReports(asList(data))
        setError('')
      })
      .catch((err) => alive && setError(errorText(err)))
    return () => {
      alive = false
    }
  }, [category, department, mine, user.id])

  // статус и поиск по тексту считаем на клиенте, чтобы показывать счётчики на чипах
  const counts = useMemo(() => {
    const c = { all: 0, active: 0 }
    for (const r of reports || []) {
      c.all += 1
      c[r.status] = (c[r.status] || 0) + 1
      if (ACTIVE_STATUSES.includes(r.status)) c.active += 1
    }
    return c
  }, [reports])

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (reports || []).filter((r) => {
      if (status === 'active' && !ACTIVE_STATUSES.includes(r.status)) return false
      if (status && status !== 'active' && r.status !== status) return false
      if (!needle) return true
      return [r.public_number, r.title, r.description, r.address].some((v) => v?.toLowerCase().includes(needle))
    })
  }, [reports, status, q])

  const chips = [
    ['', 'Все', counts.all],
    ['active', 'Активные', counts.active],
    ...Object.entries(STATUS_LABEL).map(([k, v]) => [k, v, counts[k] || 0]),
  ]

  return (
    <>
      <PageHead
        title={isResident ? 'Мои обращения' : 'Обращения'}
        subtitle={
          isResident
            ? 'Проблемы, о которых вы сообщили, и их статус'
            : 'Обращения вашего подразделения, назначенные вам и ещё не распределённые'
        }
      >
        <Link to="/reports/new" className="btn btn-accent"><i className="bi bi-plus-lg" />Сообщить о проблеме</Link>
      </PageHead>

      <div className="cc-card filters mb-3">
        <div className="row g-2">
          <div className="col-md">
            <div className="input-icon">
              <i className="bi bi-search" />
              <input className="form-control" placeholder="Номер, заголовок, адрес…" value={q} onChange={(e) => setParam('q', e.target.value)} />
            </div>
          </div>
          <div className="col-6 col-md-3">
            <select className="form-select" value={category} onChange={(e) => setParam('category', e.target.value)} aria-label="Категория">
              <option value="">Все категории</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {isStaff && (
            <>
              <div className="col-6 col-md-3">
                <select className="form-select" value={department} onChange={(e) => setParam('department', e.target.value)} aria-label="Подразделение">
                  <option value="">Все подразделения</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="col-12 col-md-auto d-flex align-items-center">
                <div className="form-check form-switch m-0">
                  <input className="form-check-input" type="checkbox" id="mine" checked={mine} onChange={(e) => setParam('mine', e.target.checked ? '1' : '')} />
                  <label className="form-check-label fw-semibold" htmlFor="mine">Назначены мне</label>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="chips mb-4">
        {chips.map(([key, label, n]) => (
          <button key={key || 'all'} className={`chip${status === key ? ' active' : ''}`} onClick={() => setParam('status', key)}>
            {label} <span className="count">{n}</span>
          </button>
        ))}
      </div>

      <ErrorAlert>{error}</ErrorAlert>
      {!reports && !error && <Loading />}
      {reports && visible.length === 0 && (
        <Empty icon="clipboard-check">
          <p className="mb-3">{reports.length ? 'По этим фильтрам ничего нет.' : 'Обращений пока нет.'}</p>
          {!reports.length && <Link to="/reports/new" className="btn btn-primary">Сообщить о проблеме</Link>}
        </Empty>
      )}
      {reports && visible.length > 0 && (
        <>
          <p className="text-muted small mb-3">
            {visible.length} {plural(visible.length, 'обращение', 'обращения', 'обращений')}
          </p>
          <div className="row g-3 g-md-4">
            {visible.map((r) => (
              <div className="col-md-6 col-xl-4" key={r.id}>
                <ReportCard r={r} />
              </div>
            ))}
          </div>
        </>
      )}
    </>
  )
}

function ReportCard({ r }) {
  return (
    <Link to={`/reports/${r.id}`} className={`cc-card report-card ${dotClass(r.status)}`}>
      <div className="d-flex justify-content-between align-items-center gap-2">
        <span className="num">{r.public_number}</span>
        <StatusBadge status={r.status} />
      </div>
      <h3>{r.title}</h3>
      <p className="desc">{r.description}</p>
      <div className="meta">
        <span><i className="bi bi-tag" />{r.category_name}</span>
        {r.address && <span><i className="bi bi-geo-alt" />{r.address}</span>}
        {r.department_name && <span><i className="bi bi-building" />{r.department_name}</span>}
        <span title={formatDate(r.created_at)}><i className="bi bi-clock" />{timeAgo(r.created_at)}</span>
        {r.is_overdue && <span className="overdue"><i className="bi bi-alarm text-danger" />Просрочено</span>}
      </div>
    </Link>
  )
}
