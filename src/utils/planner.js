import { addDays, daysUntil, formatMinutes, timeToMinutes, toDateKey } from './date'

const PRIORITY_POINTS = { high: 14, medium: 8, low: 4 }

const TYPE_BY_INDEX = ['Deep work', 'Active recall', 'Practice', 'Revision']

function splitSyllabus(syllabus = '') {
  return String(syllabus)
    .split(/[,;·\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function overlaps(start, duration, block) {
  const blockStart = timeToMinutes(block.start)
  const blockEnd = timeToMinutes(block.end)
  return start < blockEnd && start + duration > blockStart
}

function buildWeightedQueue(ranked) {
  const queue = []
  const maxWeight = Math.max(...ranked.map((entry) => Math.max(1, Math.ceil(entry.score / 18))), 1)
  for (let round = 0; round < maxWeight; round += 1) {
    ranked.forEach((entry) => {
      const weight = Math.max(1, Math.ceil(entry.score / 18))
      if (weight > round) queue.push(entry)
    })
  }
  return queue
}

/**
 * The local SmartStudy AI engine.
 *
 * It scores every subject by exam urgency, unfinished work and recent study
 * time, then packs focused blocks into free time around real classes. No data
 * leaves the browser and the same inputs always produce a sensible plan.
 */
export function generateStudyPlan(data, { horizon = 7 } = {}) {
  const subjects = data.subjects || []
  const exams = data.exams || []
  const tasks = data.tasks || []
  const timetable = data.timetable || []
  const sessions = data.sessions || []
  const preferences = data.preferences || {}

  if (!subjects.length) {
    return {
      generatedAt: new Date().toISOString(),
      items: [],
      insights: ['Add at least one subject in Settings so SmartStudy AI can build a plan.'],
      summary: 'Your plan needs a subject to get started.',
      horizon,
    }
  }

  const entries = new Map(
    subjects.map((subject) => [
      subject.id,
      {
        subject,
        score: 1,
        exam: null,
        examDays: null,
        taskCount: 0,
        lowTime: false,
        topics: [],
        assigned: 0,
        reasons: [],
      },
    ]),
  )

  exams.forEach((exam) => {
    const entry = entries.get(exam.subjectId)
    if (!entry) return
    const remaining = daysUntil(exam.date)
    if (remaining === null || remaining < 0) return

    const urgency = Math.max(0, 22 - remaining) / 22
    const prepGap = Math.max(0, 100 - (Number(exam.prep) || 0)) / 100
    entry.score += urgency * 44 + prepGap * 14
    entry.topics.push(...splitSyllabus(exam.syllabus))
    if (!entry.exam || remaining < entry.examDays) {
      entry.exam = exam
      entry.examDays = remaining
    }
    if (remaining <= 10) {
      entry.reasons.push(`Exam in ${remaining} day${remaining === 1 ? '' : 's'}`)
    }
  })

  tasks.forEach((task) => {
    if (task.completed) return
    const entry = entries.get(task.subjectId)
    if (!entry) return
    const remaining = daysUntil(task.due)
    if (remaining !== null && remaining < -3) return
    const overdueBoost = remaining !== null && remaining < 0 ? 8 : 0
    entry.score += PRIORITY_POINTS[task.priority] || 4
    entry.score += overdueBoost
    entry.taskCount += 1
    if (entry.topics.length < 4) entry.topics.push(task.title)
    if (remaining !== null && remaining <= 7) {
      entry.reasons.push(`${entry.taskCount} pending task${entry.taskCount === 1 ? '' : 's'}`)
    }
  })

  const weekAgo = toDateKey(addDays(new Date(), -7))
  const recentMinutes = new Map()
  sessions.forEach((session) => {
    if (session.date < weekAgo) return
    recentMinutes.set(session.subjectId, (recentMinutes.get(session.subjectId) || 0) + (session.minutes || 0))
  })
  entries.forEach((entry) => {
    if ((recentMinutes.get(entry.subject.id) || 0) < 45) {
      entry.lowTime = true
      entry.score += 9
    }
  })

  const ranked = [...entries.values()].sort((a, b) => b.score - a.score)
  const queue = buildWeightedQueue(ranked)
  const items = []
  let cursor = 0
  let lastSubjectId = null

  const today = new Date()
  const nowMinutes = today.getHours() * 60 + today.getMinutes()

  for (let offset = 0; offset < horizon; offset += 1) {
    const date = addDays(today, offset)
    const dateKey = toDateKey(date)
    const weekday = date.getDay()
    const isWeekend = weekday === 0 || weekday === 6
    const availableHours = isWeekend
      ? Number(preferences.weekendHours ?? 6)
      : Number(preferences.weekdayHours ?? 4)
    const preferredSlots = isWeekend
      ? ['09:00', '11:00', '14:00', '16:30', '18:30']
      : ['07:30', '17:00', '18:30', '20:00']
    const blockCount = Math.max(1, Math.min(preferredSlots.length, Math.round(availableHours / 1.5) || 2))
    const classBlocks = timetable.filter((entry) => entry.day === weekday)
    const duration = isWeekend ? 60 : 45

    let addedToday = 0
    for (const slot of preferredSlots) {
      if (addedToday >= blockCount) break
      const startMinutes = timeToMinutes(slot)
      if (offset === 0 && startMinutes < nowMinutes + 20) continue
      if (classBlocks.some((block) => overlaps(startMinutes, duration, block))) continue

      let chosen = queue[cursor % queue.length]
      let guard = 0
      while (chosen && chosen.subject.id === lastSubjectId && ranked.length > 1 && guard < 5) {
        cursor += 1
        chosen = queue[cursor % queue.length]
        guard += 1
      }
      cursor += 1
      if (!chosen) break

      const entry = chosen
      const topicPool =
        entry.topics.length > 0
          ? entry.topics
          : [
              'Core concepts & definitions',
              'Guided problem solving',
              'Active recall & summary',
              'Past questions / self-test',
            ]
      const topic = topicPool[entry.assigned % topicPool.length]
      const reasonParts = entry.reasons.length
        ? entry.reasons.slice(0, 2)
        : [entry.lowTime ? 'Low study time this week' : 'Keep momentum']
      const urgentExam = entry.examDays !== null && entry.examDays <= 6

      items.push({
        id: `plan-${dateKey}-${addedToday}-${entry.subject.id}`,
        date: dateKey,
        start: slot,
        duration,
        subjectId: entry.subject.id,
        subject: entry.subject.name,
        color: entry.subject.color,
        topic,
        type: urgentExam ? (entry.assigned % 2 === 0 ? 'Revision' : 'Practice') : TYPE_BY_INDEX[entry.assigned % TYPE_BY_INDEX.length],
        reason: reasonParts.join(' · '),
        done: false,
      })

      entry.assigned += 1
      lastSubjectId = entry.subject.id
      addedToday += 1
    }
  }

  items.sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))

  const totalMinutes = items.reduce((total, item) => total + item.duration, 0)
  const top = ranked[0]
  const mostUrgent = ranked
    .filter((entry) => entry.examDays !== null)
    .sort((a, b) => a.examDays - b.examDays)[0]
  const lagging = [...ranked].sort((a, b) => {
    const aPrep = a.exam ? Number(a.exam.prep) || 0 : 100
    const bPrep = b.exam ? Number(b.exam.prep) || 0 : 100
    return aPrep - bPrep
  })[0]
  const classHours = Math.round(
    timetable.reduce((total, entry) => total + Math.max(0, timeToMinutes(entry.end) - timeToMinutes(entry.start)), 0) / 60,
  )

  const insights = [
    mostUrgent && mostUrgent.examDays !== null
      ? `${mostUrgent.subject.name} is ${mostUrgent.examDays === 0 ? 'exam day' : `in ${mostUrgent.examDays} day${mostUrgent.examDays === 1 ? '' : 's'}`}, so it receives the most revision blocks.`
      : `${top.subject.name} has the highest workload right now, so it leads your plan.`,
    `${formatMinutes(totalMinutes)} of focused study is spread across ${items.length} blocks and scheduled around ${classHours}h of classes this week.`,
    lagging?.exam
      ? `${lagging.subject.name} has the lowest exam readiness (${lagging.exam.prep ?? 0}%) — its blocks use active recall and practice.`
      : 'Shorter blocks alternate subjects to keep recall strong and avoid marathon sessions.',
  ]

  return {
    generatedAt: new Date().toISOString(),
    items,
    insights,
    summary: `A balanced ${horizon}-day plan built from ${exams.length} exams, ${tasks.filter((task) => !task.completed).length} open tasks and your recent study habits.`,
    horizon,
  }
}

export function getPlanDays(plan) {
  const items = plan?.items || []
  const groups = new Map()
  items.forEach((item) => {
    if (!groups.has(item.date)) groups.set(item.date, [])
    groups.get(item.date).push(item)
  })
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, dayItems]) => ({
      date,
      items: dayItems.sort((a, b) => a.start.localeCompare(b.start)),
      minutes: dayItems.reduce((total, item) => total + item.duration, 0),
    }))
}

export function getTodayPlanItems(plan) {
  const key = toDateKey(new Date())
  return (plan?.items || [])
    .filter((item) => item.date === key)
    .sort((a, b) => a.start.localeCompare(b.start))
}
