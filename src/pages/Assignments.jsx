import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { asList, errorText } from '../api/client'
import { Empty, ErrorAlert, Loading, PageHead } from '../components/Feedback'
import { formatDate } from '../utils/format'

export default function Assignments() {
  const [items, setItems] = useState(null)
  const [departments, setDepartments] = useState([])
  const [department, setDepartment] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/departments/').then(({ data }) => setDepartments(asList(data))).catch(() => {})
  }, [])

  useEffect(() => {
    const params = department ? { department } : {}
    api.get('/assignments/', { params }).then(({ data }) => setItems(asList(data))).catch((err) => setError(errorText(err)))
  }, [department])

  return (
    <>
      <PageHead title="История назначений" subtitle="Кто, кому и когда передал обращения">
        <select className="form-select" value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Подразделение">
          <option value="">Все подразделения</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </PageHead>
      <ErrorAlert>{error}</ErrorAlert>
      {items === null && !error && <Loading />}
      {items?.length === 0 && <Empty icon="arrow-left-right"><p className="m-0">Назначений пока нет.</p></Empty>}
      {items?.length > 0 && (
        <div className="cc-card table-card">
          <div className="table-responsive">
            <table className="table cc-table align-middle">
              <thead>
                <tr><th>Дата</th><th>Обращение</th><th>Подразделение</th><th>Исполнитель</th><th>Назначил</th><th>Заметка</th></tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id}>
                    <td className="text-nowrap">{formatDate(a.created_at)}</td>
                    <td><Link to={`/reports/${a.report}`}>№ {a.report}</Link></td>
                    <td>{a.department_name || '—'}</td>
                    <td>{a.assignee_email || '—'}</td>
                    <td>{a.assigned_by_email || '—'}</td>
                    <td className="text-muted">{a.note || '—'}</td>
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
