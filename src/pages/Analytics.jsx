import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Clock3,
  Flame,
  Lightbulb,
  Play,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import AreaChart from '../components/charts/AreaChart'
import DonutChart from '../components/charts/DonutChart'
import BarList from '../components/charts/BarList'
import EmptyState from '../components/ui/EmptyState'
import {
  getFocusSeries,
  getLastNDays,
  getSubjectMinutes,
  getStudyStreak,
  getTaskStats,
  getTodayFocusMinutes,
  getWeeklySummary,
} from '../utils/analytics'
import { addDays, formatDate, formatMinutes, formatTime, startOfDay, todayKey } from '../utils/date'

function buildRangeSeries(sessions, days) {
  return getLastNDays(days).map((day) => ({
    ...day,
    label:
      days <= 7
        ? day.label
        : `${day.date.getMonth() + 1}/${day.date.getDate()}`,
    value: sessions
      .filter((session) => session.date === day.key)
      .reduce((total, session) => total + (session.minutes || 0), 0),
  }))
}

export default function Analytics({ onNavigate }) {
  const { data } = useApp()
  const [range, setRange] = useState(7)
  const taskStats = getTaskStats(data.tasks)
  const streak = getStudyStreak(data.sessions)
  const todayFocus = getTodayFocusMinutes(data.sessions)
  const week = getWeeklySummary(data.sessions, data.subjects)

  const rangeSeries = useMemo(() => buildRangeSeries(data.sessions, range), [data.sessions, range])
  const rangeStart = getLastNDays(range)[0].key
  const rangeSessions = useMemo(
    () => data.sessions.filter((session) => session.date >= rangeStart),
    [data.sessions, rangeStart],
  )
  const rangeMinutes = rangeSessions.reduce((total, session) => total + (session.minutes || 0), 0)
  const breakdown = getSubjectMinutes(rangeSessions, data.subjects).filter((item) => item.minutes > 0)
  const activeDays = rangeSeries.filter((day) => day.value > 0).length
  const bestDay = [...rangeSeries].sort((a, b) => b.value - a.value)[0]
  const averageSession = rangeSessions.length ? Math.round(rangeMinutes / rangeSessions.length) : 0

  const previousSeries = getFocusSeries(data.sessions, 14)
  const thisWeekMinutes = previousSeries.slice(7).reduce((total, day) => total + day.value, 0)
  const lastWeekMinutes = previousSeries.slice(0, 7).reduce((total, day) => total + day.value, 0)
  const trend = lastWeekMinutes > 0 ? Math.round(((thisWeekMinutes - lastWeekMinutes) / lastWeekMinutes) * 100) : null

  const subjectTaskBars = useMemo(
    () =>
      data.subjects
        .map((subject) => {
          const related = data.tasks.filter((task) => task.subjectId === subject.id)
          const completed = related.filter((task) => task.completed).length
          return {
            label: subject.name,
            value: related.length ? Math.round((completed / related.length) * 100) : 0,
            display: `${completed}/${related.length}`,
            color: subject.color,
            total: related.length,
          }
        })
        .filter((item) => item.total > 0)
        .sort((a, b) => b.value - a.value),
    [data.subjects, data.tasks],
  )

  const heatmap = useMemo(() => {
    const today = startOfDay(new Date())
    const mondayOffset = (today.getDay() + 6) % 7
    const thisMonday = addDays(today, -mondayOffset)
    const start = addDays(thisMonday, -28)
    const minutesByDay = new Map()
    data.sessions.forEach((session) => {
      minutesByDay.set(session.date, (minutesByDay.get(session.date) || 0) + (session.minutes || 0))
    })
    const cells = Array.from({ length: 35 }, (_, index) => {
      const date = addDays(start, index)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      const minutes = minutesByDay.get(key) || 0
      const level = minutes === 0 ? 0 : minutes < 30 ? 1 : minutes < 60 ? 2 : minutes < 100 ? 3 : 4
      return {
        key,
        minutes,
        level,
        date,
        isFuture: key > todayKey(),
        isToday: key === todayKey(),
      }
    })
    return cells
  }, [data.sessions])

  const mostStudied = breakdown[0]
  const totalRangeHours = formatMinutes(rangeMinutes)
  const completionRate = taskStats.completionRate
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

  return (
    <div className="analytics-page">
      <section className="page-toolbar card">
        <div className="toolbar-info">
          <span className="toolbar-icon tone-emerald">
            <BarChart3 size={20} />
          </span>
          <div>
            <h2>Your study story</h2>
            <p>
              {range}-day snapshot · {formatMinutes(rangeMinutes)} focused · {rangeSessions.length} sessions ·{' '}
              {activeDays} active days
            </p>
          </div>
        </div>
        <div className="toolbar-actions analytics-actions">
          <div className="range-toggle" role="group" aria-label="Analytics range">
            {[7, 14].map((days) => (
              <button
                type="button"
                key={days}
                className={range === days ? 'is-active' : ''}
                onClick={() => setRange(days)}
              >
                {days} days
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('focus')}>
            <Play size={15} fill="currentColor" /> Start focus
          </button>
        </div>
      </section>

      <div className="analytics-stats">
        <article className="card analytics-stat">
          <span className="analytics-stat-icon tone-indigo"><Clock3 size={18} /></span>
          <div>
            <span>Focus time</span>
            <strong>{formatMinutes(rangeMinutes)}</strong>
            <small>{activeDays} active day{activeDays === 1 ? '' : 's'}</small>
          </div>
        </article>
        <article className="card analytics-stat">
          <span className="analytics-stat-icon tone-violet"><Target size={18} /></span>
          <div>
            <span>Avg. session</span>
            <strong>{averageSession} min</strong>
            <small>{rangeSessions.length} pomodoro{rangeSessions.length === 1 ? '' : 's'} logged</small>
          </div>
        </article>
        <article className="card analytics-stat">
          <span className="analytics-stat-icon tone-emerald"><Sparkles size={18} /></span>
          <div>
            <span>Completion rate</span>
            <strong>{completionRate}%</strong>
            <small>{taskStats.completed} of {taskStats.total} tasks</small>
          </div>
        </article>
        <article className="card analytics-stat">
          <span className="analytics-stat-icon tone-amber"><Flame size={18} /></span>
          <div>
            <span>Study streak</span>
            <strong>{streak} day{streak === 1 ? '' : 's'}</strong>
            <small>{trend === null ? 'Build your baseline' : trend >= 0 ? `Up ${trend}% vs last week` : `Down ${Math.abs(trend)}% vs last week`}</small>
          </div>
        </article>
      </div>

      <div className="analytics-grid">
        <section className="card analytics-chart-card">
          <div className="card-head">
            <div>
              <span className="card-eyebrow">FOCUS TREND</span>
              <h2>Study minutes over time</h2>
            </div>
            <div className="chart-summary chart-summary-inline">
              <span className={`trend-pill ${trend !== null && trend >= 0 ? 'is-up' : 'is-down'}`}>
                {trend !== null && trend >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {trend === null ? 'New' : `${Math.abs(trend)}%`}
              </span>
              <span>vs previous week</span>
            </div>
          </div>
          {rangeSessions.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No focus sessions yet"
              message="Complete a Pomodoro session and your trend will start taking shape here."
              action={<button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('focus')}><Play size={14} /> Start a session</button>}
              compact
            />
          ) : (
            <AreaChart data={rangeSeries} height={250} color="#6366f1" showAverage />
          )}
          <div className="analytics-chart-footer">
            <div>
              <span>Best day</span>
              <strong>{bestDay?.value ? `${dayNames[bestDay.date.getDay()]} · ${formatMinutes(bestDay.value)}` : '—'}</strong>
            </div>
            <div>
              <span>Average / day</span>
              <strong>{formatMinutes(Math.round(rangeMinutes / range))}</strong>
            </div>
            <div>
              <span>Today</span>
              <strong>{formatMinutes(todayFocus)}</strong>
            </div>
          </div>
        </section>

        <section className="card analytics-donut-card">
          <div className="card-head">
            <div>
              <span className="card-eyebrow">BALANCE</span>
              <h2>Time by subject</h2>
            </div>
          </div>
          {breakdown.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No subject data yet"
              message="Choose a subject when you start a focus session to see the split."
              compact
            />
          ) : (
            <>
              <DonutChart
                segments={breakdown.slice(0, 6).map((item) => ({
                  label: item.name,
                  value: item.minutes,
                  color: item.color,
                }))}
                centerValue={totalRangeHours}
                centerLabel="focused"
                size={172}
              />
              {mostStudied ? (
                <p className="donut-note">
                  <Sparkles size={13} /> Most time in <strong>{mostStudied.name}</strong>. Keep an eye on the quieter subjects.
                </p>
              ) : null}
            </>
          )}
        </section>
      </div>

      <div className="analytics-grid analytics-grid-lower">
        <section className="card heatmap-card">
          <div className="card-head">
            <div>
              <span className="card-eyebrow">CONSISTENCY</span>
              <h2>Study heatmap</h2>
            </div>
            <span className="heatmap-total">{week.formattedTotal} this week</span>
          </div>
          <div className="heatmap-wrap">
            <div className="heatmap-weekdays">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="heatmap-grid">
              {heatmap.map((cell) => (
                <span
                  key={cell.key}
                  className={`heat-cell level-${cell.level} ${cell.isFuture ? 'is-future' : ''} ${cell.isToday ? 'is-today' : ''}`}
                  title={`${formatDate(cell.key, { weekday: 'short' })} · ${cell.minutes} min`}
                />
              ))}
            </div>
          </div>
          <div className="heatmap-legend">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((level) => <span className={`heat-cell level-${level}`} key={level} />)}
            <span>More</span>
            <span className="heatmap-legend-note">Last 5 weeks</span>
          </div>
        </section>

        <section className="card task-subject-card">
          <div className="card-head">
            <div>
              <span className="card-eyebrow">TASKS</span>
              <h2>Completion by subject</h2>
            </div>
            <button type="button" className="text-link" onClick={() => onNavigate('tasks')}>
              All tasks <ArrowRight size={13} />
            </button>
          </div>
          {subjectTaskBars.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No task data yet"
              message="Add assignments and tasks to see which subjects need attention."
              compact
            />
          ) : (
            <BarList items={subjectTaskBars} />
          )}
          <div className="task-subject-foot">
            <span>{taskStats.overdue > 0 ? `${taskStats.overdue} overdue task${taskStats.overdue === 1 ? '' : 's'}` : 'No overdue tasks'}</span>
            <span>{taskStats.pending} open</span>
          </div>
        </section>
      </div>

      <section className="insight-row">
        <article className="insight-card">
          <span className="insight-icon tone-indigo"><Lightbulb size={18} /></span>
          <div>
            <span>Pattern spotted</span>
            <strong>{bestDay?.value ? `${dayNames[bestDay.date.getDay()]} works best for you` : 'Your pattern starts today'}</strong>
            <p>
              {bestDay?.value
                ? `Your strongest focus day was ${dayNames[bestDay.date.getDay()]} with ${formatMinutes(bestDay.value)}. Protect that window next week.`
                : 'Log a couple of sessions and SmartStudy will reveal your strongest study days.'}
            </p>
          </div>
        </article>
        <article className="insight-card">
          <span className="insight-icon tone-violet"><Clock3 size={18} /></span>
          <div>
            <span>Session quality</span>
            <strong>{averageSession ? `${averageSession} min average session` : 'Aim for one session today'}</strong>
            <p>
              {averageSession >= 40
                ? 'Your average session is nicely substantial. Keep protecting that uninterrupted block.'
                : 'Shorter sessions still count. Try a 25-minute Pomodoro to build momentum.'}
            </p>
          </div>
        </article>
        <article className="insight-card">
          <span className="insight-icon tone-emerald"><Target size={18} /></span>
          <div>
            <span>Task health</span>
            <strong>{completionRate}% assignments complete</strong>
            <p>
              {taskStats.overdue > 0
                ? `Clear the ${taskStats.overdue} overdue item${taskStats.overdue === 1 ? '' : 's'} first, then keep the weekly plan realistic.`
                : 'Deadlines are under control. Use the AI planner to keep revision moving before exams.'}
            </p>
          </div>
        </article>
      </section>
    </div>
  )
}
