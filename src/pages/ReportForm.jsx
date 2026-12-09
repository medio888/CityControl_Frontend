import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { asList, errorText, fieldErrors } from '../api/client'
import { ErrorAlert, Loading, PageHead } from '../components/Feedback'
import MapView from '../components/MapView'
import { BISHKEK } from '../utils/format'

const EMPTY = { category: '', title: '', description: '', address: '', latitude: '', longitude: '' }

function inBishkek(lat, lon) {
  const la = Number(lat)
  const lo = Number(lon)
  return la >= BISHKEK.minLat && la <= BISHKEK.maxLat && lo >= BISHKEK.minLon && lo <= BISHKEK.maxLon
}

export default function ReportForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [files, setFiles] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(isEdit)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [geoMsg, setGeoMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/categories/').then(({ data }) => setCategories(asList(data))).catch((err) => setError(errorText(err)))
  }, [])

  useEffect(() => {
    if (!isEdit) return
    api
      .get(`/reports/${id}/`)
      .then(({ data }) =>
        setForm({
          category: String(data.category),
          title: data.title,
          description: data.description,
          address: data.address,
          latitude: data.latitude,
          longitude: data.longitude,
        }),
      )
      .catch((err) => setError(errorText(err)))
      .finally(() => setLoading(false))
  }, [id, isEdit])

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    if (errors[key] || errors.coordinates) setErrors((er) => ({ ...er, [key]: undefined, coordinates: undefined }))
  }

  const setCoords = (lat, lon) => {
    setForm((f) => ({ ...f, latitude: Number(lat).toFixed(6), longitude: Number(lon).toFixed(6) }))
    setErrors((er) => ({ ...er, latitude: undefined, longitude: undefined, coordinates: undefined }))
  }

  const locate = () => {
    if (!navigator.geolocation) return setGeoMsg('Браузер не умеет определять местоположение.')
    setGeoMsg('Определяем местоположение…')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords(pos.coords.latitude, pos.coords.longitude)
        setGeoMsg(inBishkek(pos.coords.latitude, pos.coords.longitude) ? '' : 'Вы сейчас не в Бишкеке: обращения принимаются только по Бишкеку.')
      },
      () => setGeoMsg('Не удалось определить местоположение. Введите координаты вручную.'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setErrors({})
    if (!inBishkek(form.latitude, form.longitude)) {
      setErrors({ coordinates: 'Точка должна быть в Бишкеке: широта 42.75–42.98, долгота 74.40–74.75.' })
      return
    }
    setBusy(true)
    const payload = { ...form, category: Number(form.category) }
    try {
      const { data } = isEdit ? await api.patch(`/reports/${id}/`, payload) : await api.post('/reports/', payload)
      // файлы загружаем отдельными запросами в /attachments/
      const failed = []
      for (const file of files) {
        const body = new FormData()
        body.append('report', data.id)
        body.append('file', file)
        try {
          await api.post('/attachments/', body)
        } catch (err) {
          failed.push(`${file.name}: ${errorText(err)}`)
        }
      }
      navigate(`/reports/${data.id}`, { state: { created: !isEdit, uploadErrors: failed } })
    } catch (err) {
      const fe = fieldErrors(err)
      setErrors(fe)
      setError(Object.keys(fe).length ? '' : errorText(err))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loading />

  const invalid = (key) => (errors[key] ? ' is-invalid' : '')
  const coordsOk = form.latitude && form.longitude && inBishkek(form.latitude, form.longitude)
  const activeCategories = categories.filter((c) => c.is_active || String(c.id) === form.category)

  return (
    <>
      <PageHead
        title={isEdit ? 'Редактирование обращения' : 'Сообщить о проблеме'}
        subtitle={isEdit ? 'Измените описание или место' : 'Опишите проблему и отметьте место на карте'}
      >
        <Link to={isEdit ? `/reports/${id}` : '/'} className="btn btn-soft"><i className="bi bi-arrow-left" />Назад</Link>
      </PageHead>
      <ErrorAlert>{error}</ErrorAlert>
      <form onSubmit={onSubmit} className="row g-4">
        <div className="col-lg-7">
          <div className="cc-card cc-card-body d-grid gap-3">
            <h2 className="section-title m-0"><i className="bi bi-card-text" />Что случилось</h2>
            <div>
              <label className="form-label" htmlFor="category">Категория</label>
              <select id="category" className={`form-select${invalid('category')}`} required value={form.category} onChange={set('category')}>
                <option value="">Выберите категорию…</option>
                {activeCategories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} · срок {c.sla_hours} ч</option>
                ))}
              </select>
              {errors.category && <div className="invalid-feedback">{errors.category}</div>}
            </div>
            <div>
              <label className="form-label" htmlFor="title">Заголовок</label>
              <input id="title" className={`form-control${invalid('title')}`} required maxLength={255} value={form.title} onChange={set('title')}
                placeholder="Например: яма на дороге у остановки" />
              {errors.title && <div className="invalid-feedback">{errors.title}</div>}
            </div>
            <div>
              <label className="form-label" htmlFor="description">Описание</label>
              <textarea id="description" rows={5} className={`form-control${invalid('description')}`} required value={form.description} onChange={set('description')}
                placeholder="Подробности: размер, с какого времени, чем мешает" />
              {errors.description && <div className="invalid-feedback">{errors.description}</div>}
            </div>
            {!isEdit && (
              <div>
                <label className="form-label" htmlFor="files">Фото или PDF (необязательно)</label>
                <input id="files" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf" className="form-control"
                  onChange={(e) => setFiles([...e.target.files])} />
                <small className="text-muted">JPG, PNG, WEBP или PDF, до 10 МБ каждый.</small>
              </div>
            )}
          </div>
        </div>
        <div className="col-lg-5">
          <div className="cc-card cc-card-body d-grid gap-3">
            <h2 className="section-title m-0"><i className="bi bi-geo-alt" />Где это</h2>
            <div>
              <label className="form-label" htmlFor="address">Адрес</label>
              <input id="address" className="form-control" maxLength={500} value={form.address} onChange={set('address')} placeholder="ул. Киевская, 96" />
            </div>
            <div className="row g-2">
              <div className="col-6">
                <label className="form-label" htmlFor="lat">Широта</label>
                <input id="lat" type="number" step="0.000001" className={`form-control${invalid('coordinates') || invalid('latitude')}`} required
                  value={form.latitude} onChange={set('latitude')} placeholder="42.874600" />
              </div>
              <div className="col-6">
                <label className="form-label" htmlFor="lon">Долгота</label>
                <input id="lon" type="number" step="0.000001" className={`form-control${invalid('coordinates') || invalid('longitude')}`} required
                  value={form.longitude} onChange={set('longitude')} placeholder="74.569800" />
              </div>
              {(errors.coordinates || errors.latitude || errors.longitude) && (
                <div className="col-12 text-danger small">{errors.coordinates || errors.latitude || errors.longitude}</div>
              )}
            </div>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-soft btn-sm" onClick={locate}><i className="bi bi-crosshair" />Моё местоположение</button>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setCoords(...BISHKEK.center)}><i className="bi bi-pin-map" />Центр Бишкека</button>
            </div>
            {geoMsg && <div className="small text-muted">{geoMsg}</div>}
            {coordsOk ? (
              <MapView lat={form.latitude} lon={form.longitude} address={form.address} />
            ) : (
              <div className="hint-box">
                <i className="bi bi-info-circle me-1" />Принимаются только точки в Бишкеке. Координаты можно скопировать из 2ГИС или Google Карт.
              </div>
            )}
          </div>
        </div>
        <div className="col-12 d-flex justify-content-end gap-2">
          <Link to={isEdit ? `/reports/${id}` : '/'} className="btn btn-soft btn-lg">Отмена</Link>
          <button className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-send" />}
            {isEdit ? 'Сохранить' : 'Отправить обращение'}
          </button>
        </div>
      </form>
    </>
  )
}
