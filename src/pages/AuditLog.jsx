import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { asList, errorText } from '../api/client'
import { Empty, ErrorAlert, Loading, PageHead } from '../components/Feedback'
import { formatDate } from '../utils/format'

const ACTIONS = {
  REPORT_CREATED: 'Создано обращение',
  REPORT_STATUS_CHANGED: 'Смена статуса',
  REPORT_ASSIGNED: 'Назначение',
}

export default function AuditLog() {
  const [items, setItems] = useState(null)
  const [action, setAction] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const params = action ? { action } : {}
    api.get('/analytics/audit-logs/', { params }).then(({ data }) => setItems(asList(data))).catch((err) => setError(errorText(err)))
  }, [action])

  return (
    <>
      <PageHead title="Журнал аудита" subtitle="Все действия с обращениями (только для администратора)">
        <select className="form-select" value={action} onChange={(e) => setAction(e.target.value)} aria-label="Действие">
          <option value="">Все действия</option>
          {Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </PageHead>
      <ErrorAlert>{error}</ErrorAlert>
      {items === null && !error && <Loading />}
      {items?.length === 0 && <Empty icon="shield"><p className="m-0">Записей нет.</p></Empty>}
      {items?.length > 0 && (
        <div className="cc-card table-card">
          <div className="table-responsive">
            <table className="table cc-table align-middle">
              <thead>
                <tr><th>Время</th><th>Кто</th><th>Действие</th><th>Объект</th><th>Детали</th></tr>
              </thead>
              <tbody>
                {items.map((l) => (
                  <tr key={l.id}>
                    <td className="text-nowrap">{formatDate(l.created_at)}</td>
                    <td>{l.actor_email || 'аноним'}</td>
                    <td><span className="pill">{ACTIONS[l.action] || l.action}</span></td>
                    <td>
                      {l.target_type === 'Report' ? <Link to={`/reports/${l.target_id}`}>Обращение № {l.target_id}</Link> : `${l.target_type} #${l.target_id}`}
                    </td>
                    <td><pre className="json">{JSON.stringify(l.metadata, null, 0)}</pre></td>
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
