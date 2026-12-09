import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { asList, errorText } from '../api/client'
import { Empty, ErrorAlert, Loading, PageHead, SuccessAlert } from '../components/Feedback'
import { formatDate, timeAgo } from '../utils/format'

export default function Notifications() {
  const [items, setItems] = useState(null)
  const [onlyUnread, setOnlyUnread] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(() => {
    const params = onlyUnread ? { is_read: false } : {}
    api.get('/notifications/', { params }).then(({ data }) => setItems(asList(data))).catch((err) => setError(errorText(err)))
  }, [onlyUnread])

  useEffect(() => {
    load()
  }, [load])

  const markRead = async (n) => {
    try {
      const { data } = await api.post(`/notifications/${n.id}/read/`)
      setItems((list) => list.map((x) => (x.id === n.id ? data : x)))
    } catch (err) {
      setError(errorText(err))
    }
  }

  const markAll = async () => {
    try {
      const { data } = await api.post('/notifications/read-all/')
      setNotice(`Отмечено прочитанными: ${data.marked_read}`)
      load()
    } catch (err) {
      setError(errorText(err))
    }
  }

  const unread = items?.filter((n) => !n.is_read).length || 0

  return (
    <>
      <PageHead title="Уведомления" subtitle={unread ? `Непрочитанных: ${unread}` : 'Все уведомления прочитаны'}>
        <div className="btn-group">
          <button className={`btn ${!onlyUnread ? 'btn-primary' : 'btn-soft'}`} onClick={() => setOnlyUnread(false)}>Все</button>
          <button className={`btn ${onlyUnread ? 'btn-primary' : 'btn-soft'}`} onClick={() => setOnlyUnread(true)}>Непрочитанные</button>
        </div>
        <button className="btn btn-soft" onClick={markAll} disabled={!unread}><i className="bi bi-check2-all" />Прочитать все</button>
      </PageHead>
      <SuccessAlert>{notice}</SuccessAlert>
      <ErrorAlert>{error}</ErrorAlert>
      {items === null && !error && <Loading />}
      {items?.length === 0 && <Empty icon="bell-slash"><p className="m-0">Уведомлений нет.</p></Empty>}
      {items?.length > 0 && (
        <div className="cc-card overflow-hidden">
          {items.map((n) => (
            <div key={n.id} className={`notif${n.is_read ? '' : ' unread'}`}>
              <span className="ico"><i className={`bi bi-${n.is_read ? 'bell' : 'bell-fill'}`} /></span>
              <div className="flex-grow-1 min-w-0">
                <div className="fw-bold">{n.title}</div>
                <div className="text-muted small">{n.message}</div>
                <div className="small mt-1 d-flex flex-wrap gap-3">
                  <span className="text-muted" title={formatDate(n.created_at)}>{timeAgo(n.created_at)}</span>
                  {n.report && <Link to={`/reports/${n.report}`} onClick={() => !n.is_read && markRead(n)}>Открыть обращение</Link>}
                </div>
              </div>
              {!n.is_read && (
                <button className="btn btn-soft btn-sm align-self-start" onClick={() => markRead(n)} title="Отметить прочитанным">
                  <i className="bi bi-check2 m-0" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  )
}
