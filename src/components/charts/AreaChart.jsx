function smoothLine(points) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let path = `M ${points[0].x} ${points[0].y}`
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[index - 1] || points[index]
    const current = points[index]
    const next = points[index + 1]
    const after = points[index + 2] || next
    const control1X = current.x + (next.x - previous.x) / 6
    const control1Y = current.y + (next.y - previous.y) / 6
    const control2X = next.x - (after.x - current.x) / 6
    const control2Y = next.y - (after.y - current.y) / 6
    path += ` C ${control1X} ${control1Y}, ${control2X} ${control2Y}, ${next.x} ${next.y}`
  }
  return path
}

export default function AreaChart({
  data = [],
  height = 230,
  color = '#6366f1',
  unit = 'm',
  showAverage = false,
}) {
  const width = 720
  const padding = { top: 18, right: 18, bottom: 34, left: 42 }
  const innerWidth = width - padding.left - padding.right
  const innerHeight = height - padding.top - padding.bottom
  const values = data.map((entry) => Number(entry.value) || 0)
  const dataMax = Math.max(...values, 1)
  const roughMax = dataMax * 1.2
  const step = roughMax <= 60 ? 15 : roughMax <= 120 ? 30 : 60
  const max = Math.max(step, Math.ceil(roughMax / step) * step)
  const average = values.length ? values.reduce((total, value) => total + value, 0) / values.length : 0

  const points = data.map((entry, index) => ({
    x:
      data.length === 1
        ? padding.left + innerWidth / 2
        : padding.left + (index / (data.length - 1)) * innerWidth,
    y: padding.top + innerHeight - ((Number(entry.value) || 0) / max) * innerHeight,
    ...entry,
  }))

  const linePath = smoothLine(points)
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padding.top + innerHeight} L ${points[0].x} ${padding.top + innerHeight} Z`
      : ''
  const gradientId = `area-gradient-${color.replace('#', '')}`
  const ticks = 4

  return (
    <div className="area-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Study activity chart">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {Array.from({ length: ticks + 1 }, (_, index) => {
          const value = Math.round((max / ticks) * index)
          const y = padding.top + innerHeight - (value / max) * innerHeight
          return (
            <g key={index}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="var(--chart-grid)"
                strokeDasharray={index === 0 ? '0' : '4 5'}
              />
              <text x={padding.left - 10} y={y + 4} textAnchor="end" className="chart-axis-text">
                {value}
              </text>
            </g>
          )
        })}

        {showAverage && average > 0 ? (
          <g>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={padding.top + innerHeight - (average / max) * innerHeight}
              y2={padding.top + innerHeight - (average / max) * innerHeight}
              stroke={color}
              strokeOpacity="0.4"
              strokeDasharray="5 5"
            />
          </g>
        ) : null}

        {areaPath ? <path d={areaPath} fill={`url(#${gradientId})`} /> : null}
        {linePath ? (
          <path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {points.map((point) => (
          <g key={point.key || point.label}>
            <circle cx={point.x} cy={point.y} r="8" fill={color} fillOpacity="0.1" />
            <circle cx={point.x} cy={point.y} r="4" fill="var(--surface)" stroke={color} strokeWidth="2.5">
              <title>{`${point.label}: ${point.value}${unit}`}</title>
            </circle>
            <text x={point.x} y={height - 10} textAnchor="middle" className="chart-axis-text">
              {point.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}
