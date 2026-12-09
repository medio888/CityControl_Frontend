import { STATUS_LABEL } from '../api/client'
import { STATUS_STYLE } from '../utils/format'

export default function StatusBadge({ status }) {
  const st = STATUS_STYLE[status] || { icon: 'circle', cls: 'st-closed' }
  return (
    <span className={`status ${st.cls}`}>
      <i className={`bi bi-${st.icon}`} />
      {STATUS_LABEL[status] || status}
    </span>
  )
}

