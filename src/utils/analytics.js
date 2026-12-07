import { daysUntil, getLastNDays, todayKey, toDateKey, formatMinutes } from './date'

export { getLastNDays }

export function getTodaySessions(sessions = []) {
  const key = todayKey()
  return sessions.filter((session) => session.date === key)
}

export function getTodayFocusMinutes(sessions = []) {
  return getTodaySessions(sessions).reduce((total, session) => total + (session.minutes || 0), 0)
}

export function getFocusSeries(sessions = [], days = 7) {
  return getLastNDays(days).map((day) => {
    const daySessions = sessions.filter((session) => session.date === day.key)
    return {
      ...day,
      value: daySessions.reduce((total, session) => total + (session.minutes || 0), 0),
      sessions: daySessions.length,
    }
  })
}

export function getTotalFocusMinutes(sessions = [], fromKey = null, toKey = null) {
  return sessions.reduce((total, session) => {
    if (fromKey && session.date < fromKey) return total
    if (toKey && session.date > toKey) return total
    return total + (session.minutes || 0)
  }, 0)
}

export function getStudyStreak(sessions = []) {
  const days = new Set(sessions.filter((s) => s.minutes > 0).map((s) => s.date))
  if (days.size === 0) return 0

  let cursor = new Date()
  if (!days.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
    if (!days.has(toDateKey(cursor))) return 0
  }

  let streak = 0
  while (days.has(toDateKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function getSubjectMinutes(sessions = [], subjects = []) {
  const map = new Map()
  subjects.forEach((subject) => {
    map.set(subject.id, {
      id: subject.id,
      name: subject.name,
      color: subject.color,
      minutes: 0,
    })
  })

  sessions.forEach((session) => {
    if (!map.has(session.subjectId)) {
      map.set(session.subjectId, {
        id: session.subjectId,
        name: 'Other',
        color: '#94a3b8',
        minutes: 0,
      })
    }
    const entry = map.get(session.subjectId)
    entry.minutes += session.minutes || 0
  })

  return [...map.values()].sort((a, b) => b.minutes - a.minutes)
}

export function getTaskStats(tasks = []) {
  const completed = tasks.filter((task) => task.completed)
  const pending = tasks.filter((task) => !task.completed)
  const overdue = pending.filter((task) => {
    const diff = daysUntil(task.due)
    return diff !== null && diff < 0
  })
  const today = pending.filter((task) => daysUntil(task.due) === 0)
  const thisWeek = pending.filter((task) => {
    const diff = daysUntil(task.due)
    return diff !== null && diff >= 0 && diff <= 7
  })

  return {
    total: tasks.length,
    completed: completed.length,
    pending: pending.length,
    overdue: overdue.length,
    today: today.length,
    thisWeek: thisWeek.length,
    completionRate: tasks.length ? Math.round((completed.length / tasks.length) * 100) : 0,
  }
}

export function getNextExam(exams = []) {
  return [...exams]
    .filter((exam) => {
      const diff = daysUntil(exam.date)
      return diff !== null && diff >= 0
    })
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0]
}

export function getUpcomingExams(exams = [], limit = null) {
  const sorted = [...exams]
    .filter((exam) => {
      const diff = daysUntil(exam.date)
      return diff !== null && diff >= 0
    })
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  return limit ? sorted.slice(0, limit) : sorted
}

export function getTodayClasses(timetable = []) {
  const today = new Date().getDay()
  return timetable
    .filter((entry) => entry.day === today)
    .sort((a, b) => a.start.localeCompare(b.start))
}

export function getSubjectName(subjects = [], subjectId) {
  return subjects.find((subject) => subject.id === subjectId)?.name || 'General'
}

export function getSubject(subjects = [], subjectId) {
  return subjects.find((subject) => subject.id === subjectId) || null
}

export function getWeeklySummary(sessions = [], subjects = []) {
  const series = getFocusSeries(sessions, 7)
  const totalMinutes = series.reduce((total, day) => total + day.value, 0)
  const activeDays = series.filter((day) => day.value > 0).length
  const bestDay = [...series].sort((a, b) => b.value - a.value)[0]
  const breakdown = getSubjectMinutes(sessions, subjects)

  return {
    series,
    totalMinutes,
    formattedTotal: formatMinutes(totalMinutes),
    activeDays,
    averageMinutes: Math.round(totalMinutes / 7),
    bestDay,
    breakdown,
    streak: getStudyStreak(sessions),
  }
}
