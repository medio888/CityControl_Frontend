import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorText, STATUS_LABEL } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { ErrorAlert, Loading, PageHead } from '../components/Feedback'
import { dotClass } from '../utils/format'

export default function Analytics() {
  const { isAdmin } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/analytics/summary/').then(({ data }) => setData(data)).catch((err) => setError(errorText(err)))
  }, [])

  if (error) return <ErrorAlert>{error}</ErrorAlert>
  if (!data) return <Loading />

  const count = (s) => data.by_status.find((x) => x.status === s)?.count || 0
  const active = ['NEW', 'UNDER_REVIEW', 'NEEDS_INFO', 'ASSIGNED', 'IN_PROGRESS'].reduce((sum, s) => sum + count(s), 0)
  const done = count('RESOLVED') + count('CLOSED')

  return (
    <>
      <PageHead title="Аналитика" subtitle={isAdmin ? 'Все обращения города' : 'Обращения ваших подразделений и назначенные вам'} />
      <div className="row g-3 g-md-4 mb-4">
        <Kpi icon="collection" label="Всего обращений" value={data.total_reports} />
        <Kpi icon="hourglass-split" label="В работе" value={active} tone="accent" />
        <Kpi icon="check2-circle" label="Выполнено и закрыто" value={done} />
        <Kpi icon="alarm" label="Просрочено (активные)" value={data.overdue_active_reports} tone="danger" />
      </div>
      <div className="row g-4">
        <div className="col-lg-6">
          <Bars
            title="По статусам"
            icon="pie-chart"
            total={data.total_reports}
            rows={data.by_status.map((s) => ({ key: s.status, label: STATUS_LABEL[s.status] || s.status, count: s.count, cls: dotClass(s.status), to: `/?status=${s.status}` }))}
          />
        </div>
        <div className="col-lg-6">
          <Bars
            title="По категориям"
            icon="tags"
            total={data.total_reports}
            rows={data.by_category.map((c) => ({ key: c.category__id, label: c.category__name, count: c.count, to: `/?category=${c.category__id}` }))}
          />
        </div>
        <div className="col-12">
          <Bars
            title="По подразделениям"
            icon="building"
            total={data.total_reports}
            rows={data.by_department.map((d) => ({
              key: d.department__id ?? 'none',
              label: d.department__name || 'Не распределено',
              count: d.count,
              to: d.department__id ? `/?department=${d.department__id}` : null,
            }))}
          />
        </div>
      </div>
    </>
  )
}

function Kpi({ icon, label, value, tone = '' }) {
  return (
    <div className="col-6 col-lg-3">
      <div className={`cc-card kpi ${tone}`}>
        <i className={`bi bi-${icon} mb-3`} />
        <div className="value">{value}</div>
        <div className="label">{label}</div>
      </div>
    </div>
  )
}

function Bars({ title, icon, rows, total }) {
  const max = Math.max(1, ...rows.map((r) => r.count))
  return (
    <div className="cc-card cc-card-body h-100">
      <h2 className="section-title"><i className={`bi bi-${icon}`} />{title}</h2>
      {rows.length === 0 && <p className="text-muted m-0">Данных пока нет.</p>}
      {rows.map((r) => (
        <div className={`bar-row ${r.cls || ''}`} key={r.key}>
          {r.to ? <Link to={r.to} className="text-truncate">{r.label}</Link> : <span className="text-truncate">{r.label}</span>}
          <div className="track" title={`${Math.round((r.count / Math.max(total, 1)) * 100)}%`}>
            <div className="fill" style={{ width: `${(r.count / max) * 100}%` }} />
          </div>
          <b>{r.count}</b>
        </div>
      ))}
    </div>
  )
}
