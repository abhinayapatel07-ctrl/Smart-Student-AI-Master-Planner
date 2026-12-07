import { useEffect, useState } from 'react'
import { getCountdownParts } from '../../utils/date'

function pad(value) {
  return String(Math.max(0, value)).padStart(2, '0')
}

export default function Countdown({ date, time = '00:00', label = true, compact = false }) {
  const [, setTick] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => setTick((value) => value + 1), 1000)
    return () => clearInterval(interval)
  }, [])

  const parts = getCountdownParts(date, time)
  if (!parts) return null

  if (compact) {
    return (
      <span className="countdown-compact">
        {parts.days > 0 ? `${parts.days}d ` : ''}
        {pad(parts.hours)}:{pad(parts.minutes)}:{pad(parts.seconds)}
      </span>
    )
  }

  const units = [
    { value: parts.days, label: 'Days' },
    { value: parts.hours, label: 'Hours' },
    { value: parts.minutes, label: 'Mins' },
    { value: parts.seconds, label: 'Secs' },
  ]

  return (
    <div className="countdown">
      {units.map((unit) => (
        <div className="countdown-unit" key={unit.label}>
          <strong>{pad(unit.value)}</strong>
          {label ? <span>{unit.label}</span> : null}
        </div>
      ))}
    </div>
  )
}
