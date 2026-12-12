export function Loading({ cards = 0 }) {
  if (cards) {
    return (
      <div className="row g-4">
        {Array.from({ length: cards }, (_, i) => (
          <div className="col-sm-6 col-lg-4" key={i}>
            <div className="skeleton" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="text-center py-5 text-muted">
      <div
        className="spinner-border spinner-border-sm me-2"
        role="status"
      />
      Загрузка...
    </div>
  )
}

export function ErrorAlert({ children }) {
  if (!children) return null

  return (
    <div className="alert alert-danger d-flex gap-2 align-items-start">
      <i className="bi bi-exclamation-circle-fill mt-1" />
      <div>{children}</div>
    </div>
  )
}

export function SuccessAlert({ children }) {
  if (!children) return null

  return (
    <div className="alert alert-success d-flex gap-2 align-items-start">
      <i className="bi bi-check-circle-fill mt-1" />
      <div>{children}</div>
    </div>
  )
}

export function Empty({ icon = 'inbox', children }) {
  return (
    <div className="cc-card empty">
      <i className={`bi bi-${icon}`} />
      {children}
    </div>
  )
}

export function PageHead({ title, subtitle, children }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>

      {children && (
        <div className="d-flex flex-wrap gap-2">
          {children}
        </div>
      )}
    </div>
  )
}
