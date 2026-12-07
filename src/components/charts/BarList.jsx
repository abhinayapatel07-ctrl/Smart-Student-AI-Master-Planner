import { formatMinutes } from '../../utils/date'

export default function BarList({ items = [], emptyLabel = 'No data yet' }) {
  const max = Math.max(...items.map((item) => Number(item.value) || 0), 1)

  if (!items.length) {
    return <p className="muted-text">{emptyLabel}</p>
  }

  return (
    <div className="bar-list">
      {items.map((item) => (
        <div className="bar-list-row" key={item.label}>
          <div className="bar-list-head">
            <span className="bar-list-name">
              {item.color ? <span className="legend-dot" style={{ background: item.color }} /> : null}
              {item.label}
            </span>
            <span className="bar-list-value">{item.display || formatMinutes(item.value)}</span>
          </div>
          <div className="bar-list-track">
            <span
              className="bar-list-fill"
              style={{
                width: `${Math.max(3, ((Number(item.value) || 0) / max) * 100)}%`,
                background: item.color || 'var(--primary)',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
