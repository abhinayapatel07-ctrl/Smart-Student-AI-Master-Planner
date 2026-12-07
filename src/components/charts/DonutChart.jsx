export default function DonutChart({
  segments = [],
  size = 176,
  thickness = 18,
  centerValue = '',
  centerLabel = '',
}) {
  const total = segments.reduce((sum, segment) => sum + (Number(segment.value) || 0), 0)
  const radius = (size - thickness) / 2
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <div className="donut-wrap">
      <div className="donut" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Study time by subject">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--surface-soft)"
            strokeWidth={thickness}
          />
          {total > 0
            ? segments
                .filter((segment) => Number(segment.value) > 0)
                .map((segment) => {
                  const value = Number(segment.value)
                  const length = (value / total) * circumference
                  const dashOffset = -offset
                  offset += length
                  return (
                    <circle
                      key={segment.label}
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={segment.color}
                      strokeWidth={thickness}
                      strokeLinecap="round"
                      strokeDasharray={`${Math.max(0, length - 3)} ${circumference}`}
                      strokeDashoffset={dashOffset}
                      transform={`rotate(-90 ${size / 2} ${size / 2})`}
                    >
                      <title>{`${segment.label}: ${value} min`}</title>
                    </circle>
                  )
                })
            : null}
        </svg>
        <div className="donut-center">
          <strong>{centerValue}</strong>
          <span>{centerLabel}</span>
        </div>
      </div>
      <ul className="donut-legend">
        {segments.map((segment) => (
          <li key={segment.label}>
            <span className="legend-dot" style={{ background: segment.color }} />
            <span className="legend-label">{segment.label}</span>
            <span className="legend-value">{segment.value}m</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
