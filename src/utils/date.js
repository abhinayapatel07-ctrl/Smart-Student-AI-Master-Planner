// Small, dependency-free date helpers used across the planner.
// Date keys are always local-time `YYYY-MM-DD` strings so time zones never
// shift a class or assignment into the wrong day.

export const WEEK_DAYS = [
  { value: 1, label: 'Mon', long: 'Monday' },
  { value: 2, label: 'Tue', long: 'Tuesday' },
  { value: 3, label: 'Wed', long: 'Wednesday' },
  { value: 4, label: 'Thu', long: 'Thursday' },
  { value: 5, label: 'Fri', long: 'Friday' },
  { value: 6, label: 'Sat', long: 'Saturday' },
  { value: 0, label: 'Sun', long: 'Sunday' },
]

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function toDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function fromDateKey(key) {
  if (!key) return null
  if (key instanceof Date) return new Date(key)
  const [year, month, day] = String(key).split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

export function startOfDay(date = new Date()) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

export function addDays(date, amount) {
  const d = new Date(date)
  d.setDate(d.getDate() + amount)
  return d
}

export function todayKey() {
  return toDateKey(new Date())
}

export function daysUntil(dateKey) {
  const target = fromDateKey(dateKey)
  if (!target) return null
  return Math.round((startOfDay(target) - startOfDay(new Date())) / 86400000)
}

export function formatDate(value, options = {}) {
  const date = typeof value === 'string' ? fromDateKey(value) : value
  if (!date || Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...options,
  })
}

export function formatLongDate(value = new Date()) {
  const date = typeof value === 'string' ? fromDateKey(value) : value
  if (!date) return '—'
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

export function formatTime(value) {
  if (!value || typeof value !== 'string') return '—'
  const [hours, minutes] = value.split(':').map(Number)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return value
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12
  return `${displayHour}:${String(minutes).padStart(2, '0')} ${period}`
}

export function formatMinutes(totalMinutes = 0) {
  const minutes = Math.max(0, Math.round(totalMinutes))
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest}m`
  if (rest === 0) return `${hours}h`
  return `${hours}h ${rest}m`
}

export function timeToMinutes(value) {
  if (!value) return 0
  const [hours, minutes] = value.split(':').map(Number)
  return (hours || 0) * 60 + (minutes || 0)
}

export function minutesToTime(totalMinutes) {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440
  const hours = Math.floor(normalized / 60)
  const minutes = normalized % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function getNowMinutes() {
  const now = new Date()
  return now.getHours() * 60 + now.getMinutes()
}

export function getGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  if (hour < 21) return 'Good evening'
  return 'Working late'
}

export function getWeekDates(reference = new Date()) {
  const current = startOfDay(reference)
  const day = current.getDay()
  const mondayOffset = day === 0 ? -6 : 1 - day
  const monday = addDays(current, mondayOffset)
  return WEEK_DAYS.map((entry, index) => {
    const date = addDays(monday, index)
    return {
      ...entry,
      date,
      key: toDateKey(date),
      dayNumber: date.getDate(),
      isToday: toDateKey(date) === todayKey(),
    }
  })
}

export function getLastNDays(count = 7, reference = new Date()) {
  const days = []
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = addDays(startOfDay(reference), -i)
    days.push({
      date,
      key: toDateKey(date),
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      shortLabel: date.toLocaleDateString('en-US', { weekday: 'narrow' }),
      dayNumber: date.getDate(),
      isToday: i === 0,
    })
  }
  return days
}

export function relativeDue(dateKey) {
  if (!dateKey) return 'No due date'
  const diff = daysUntil(dateKey)
  if (diff === null) return 'No due date'
  if (diff < -1) return `${Math.abs(diff)} days overdue`
  if (diff === -1) return 'Overdue by 1 day'
  if (diff === 0) return 'Due today'
  if (diff === 1) return 'Due tomorrow'
  if (diff < 7) return `Due in ${diff} days`
  return `Due ${formatDate(dateKey)}`
}

export function isOverdue(dateKey) {
  const diff = daysUntil(dateKey)
  return diff !== null && diff < 0
}

export function getCountdownParts(targetDate, targetTime = '00:00') {
  const date = fromDateKey(targetDate)
  if (!date) return null
  const [hours, minutes] = (targetTime || '00:00').split(':').map(Number)
  date.setHours(hours || 0, minutes || 0, 0, 0)
  const diff = date.getTime() - Date.now()
  const safe = Math.max(0, diff)
  return {
    total: diff,
    days: Math.floor(safe / 86400000),
    hours: Math.floor((safe % 86400000) / 3600000),
    minutes: Math.floor((safe % 3600000) / 60000),
    seconds: Math.floor((safe % 60000) / 1000),
    isPast: diff <= 0,
  }
}

export function formatDurationClock(totalSeconds) {
  const safe = Math.max(0, Math.round(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function isSameDateKey(a, b) {
  return toDateKey(a) === toDateKey(b)
}

export function dayLabelForOffset(offset) {
  if (offset === 0) return 'Today'
  if (offset === 1) return 'Tomorrow'
  const date = addDays(new Date(), offset)
  return date.toLocaleDateString('en-US', { weekday: 'long' })
}
