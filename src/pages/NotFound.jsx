import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="cc-card empty">
      <i className="bi bi-signpost-split" />
      <h1 className="h3">Страница не найдена</h1>
      <p>Такого адреса нет.</p>
      <Link to="/" className="btn btn-primary">К обращениям</Link>
    </div>
  )
}
