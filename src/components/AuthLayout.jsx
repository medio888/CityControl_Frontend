export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="cc-card auth-wrap">
      <div className="row g-0">
        <div className="col-md-5 d-none d-md-block">
          <div className="auth-side">
            <div className="brand text-white">
              <span className="brand-mark">
                <i className="bi bi-geo-alt-fill" />
              </span>
              CityControl
            </div>

            <div>
              <h2 className="mb-4">
                Заметили проблему в городе? Сообщите о ней
              </h2>

              <ul>
                <li>
                  <i className="bi bi-check-circle-fill" />
                  Ямы, освещение, вода, мусор
                </li>
                <li>
                  <i className="bi bi-check-circle-fill" />
                  Точка на карте и фотографии
                </li>
                <li>
                  <i className="bi bi-check-circle-fill" />
                  Статус и срок исполнения
                </li>
                <li>
                  <i className="bi bi-check-circle-fill" />
                  Уведомления об изменениях
                </li>
              </ul>
            </div>

            <small className="text-white-50">
              Бишкек, Кыргызская Республика
            </small>
          </div>
        </div>

        <div className="col-md-7">
          <div className="p-4 p-md-5">
            <h1 className="h2 mb-1">{title}</h1>

            {subtitle && (
              <p className="text-muted mb-4">{subtitle}</p>
            )}

            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
