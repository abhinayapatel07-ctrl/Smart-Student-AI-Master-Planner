import {
  ArrowRight,
  BellRing,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Flame,
  GraduationCap,
  ListChecks,
  MapPin,
  Play,
  Plus,
  Sparkles,
  Timer,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useFocusTimer } from '../context/FocusContext'
import { useToast } from '../context/ToastContext'
import EmptyState from '../components/ui/EmptyState'
import ProgressRing from '../components/ui/ProgressRing'
import Countdown from '../components/ui/Countdown'
import AreaChart from '../components/charts/AreaChart'
import {
  getFocusSeries,
  getNextExam,
  getStudyStreak,
  getTaskStats,
  getTodayClasses,
  getTodayFocusMinutes,
} from '../utils/analytics'
import {
  daysUntil,
  formatLongDate,
  formatMinutes,
  formatTime,
  getGreeting,
  getNowMinutes,
  relativeDue,
  timeToMinutes,
} from '../utils/date'
import { getPlanDays, getTodayPlanItems } from '../utils/planner'

function subjectColor(subjects, id) {
  return subjects.find((subject) => subject.id === id)?.color || '#6366f1'
}

function StatCard({ icon: Icon, label, value, detail, tone = 'indigo', progress = null }) {
  return (
    <article className={`stat-card tone-${tone}`}>
      <div className="stat-card-top">
        <span className="stat-icon">
          <Icon size={19} />
        </span>
        {detail ? <span className="stat-detail">{detail}</span> : null}
      </div>
      <p className="stat-value">{value}</p>
      <p className="stat-label">{label}</p>
      {progress !== null ? (
        <div className="stat-track">
          <span style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </div>
      ) : null}
    </article>
  )
}

function TaskCheck({ task, onToggle }) {
  return (
    <button
      type="button"
      className={`task-check ${task.completed ? 'is-checked' : ''}`}
      aria-label={task.completed ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
      onClick={() => onToggle(task.id)}
    >
      {task.completed ? <Check size={13} strokeWidth={3} /> : null}
    </button>
  )
}

export default function Dashboard({ onNavigate }) {
  const { data, toggleTask, togglePlanItem } = useApp()
  const { startSession } = useFocusTimer()
  const { push } = useToast()

  const nowMinutes = getNowMinutes()
  const todayClasses = getTodayClasses(data.timetable)
  const taskStats = getTaskStats(data.tasks)
  const nextExam = getNextExam(data.exams)
  const upcomingExams = data.exams
    .filter((exam) => (daysUntil(exam.date) ?? -1) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))
  const pendingTasks = [...data.tasks]
    .filter((task) => !task.completed)
    .sort((a, b) => `${a.due}${a.priority}`.localeCompare(`${b.due}${b.priority}`))
  const series = getFocusSeries(data.sessions, 7)
  const weekMinutes = series.reduce((total, day) => total + day.value, 0)
  const todayMinutes = getTodayFocusMinutes(data.sessions)
  const streak = getStudyStreak(data.sessions)
  const goal = Number(data.preferences.dailyGoalMinutes) || 120
  const goalProgress = Math.round(Math.min(1, todayMinutes / goal) * 100)
  const planToday = getTodayPlanItems(data.plan)
  const planDays = getPlanDays(data.plan)
  const nextPlanDay = planDays.find((day) => day.date >= new Date().toISOString().slice(0, 10))
  const planFocusItems = (planToday.length ? planToday : nextPlanDay?.items || []).slice(0, 3)
  const todayReminders = data.reminders
    .filter((reminder) => reminder.enabled && reminder.days.includes(new Date().getDay()))
    .sort((a, b) => a.time.localeCompare(b.time))
  const nextClass = todayClasses.find((entry) => timeToMinutes(entry.end) > nowMinutes)
  const currentClass = todayClasses.find(
    (entry) => timeToMinutes(entry.start) <= nowMinutes && timeToMinutes(entry.end) > nowMinutes,
  )
  const nextReminder = todayReminders.find((reminder) => reminder.time >= `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`)

  const firstName = (data.profile.name || 'Student').split(' ')[0]
  const nextExamDays = nextExam ? daysUntil(nextExam.date) : null

  function handleToggleTask(id) {
    const task = data.tasks.find((item) => item.id === id)
    toggleTask(id)
    if (task && !task.completed) push('Task completed. Nice work!', { title: 'One less thing' })
  }

  function handleStartPlanItem(item) {
    startSession({ subjectId: item.subjectId, minutes: item.duration })
    push(`${item.subject} focus session started — ${item.duration} minutes.`, { title: 'Focus mode on' })
    onNavigate('focus')
  }

  return (
    <div className="dashboard-page">
      <section className="hero-banner">
        <div className="hero-orb hero-orb-one" />
        <div className="hero-orb hero-orb-two" />
        <div className="hero-copy">
          <span className="hero-date">
            <CalendarDays size={14} />
            {formatLongDate()}
          </span>
          <h2>
            {getGreeting()}, {firstName} <span className="hero-wave">👋</span>
          </h2>
          <p>
            {todayClasses.length > 0
              ? `${todayClasses.length} class${todayClasses.length === 1 ? '' : 'es'} today`
              : 'No classes today'}
            {taskStats.today > 0 ? ` · ${taskStats.today} task${taskStats.today === 1 ? '' : 's'} due` : ''}
            {nextExamDays !== null
              ? ` · ${nextExamDays === 0 ? 'exam day is here' : `${nextExamDays} day${nextExamDays === 1 ? '' : 's'} to ${nextExam?.title.split(' — ')[0]}`}`
              : ''}
            . Let’s make it count.
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-hero-primary" onClick={() => onNavigate('focus')}>
              <Play size={16} fill="currentColor" />
              Start focus session
            </button>
            <button type="button" className="btn btn-hero-ghost" onClick={() => onNavigate('planner')}>
              <Sparkles size={16} />
              Plan my week
            </button>
          </div>
          <div className="hero-pills">
            <span className="hero-pill">
              <Flame size={14} /> {streak > 0 ? `${streak}-day streak` : 'Start a streak'}
            </span>
            <span className="hero-pill">
              <Zap size={14} /> {weekMinutes > 0 ? `${formatMinutes(weekMinutes)} focused this week` : 'Fresh week ahead'}
            </span>
          </div>
        </div>

        <div className="hero-side">
          <div className="hero-goal-card">
            <ProgressRing
              progress={goalProgress / 100}
              size={118}
              stroke={9}
              color="#ffffff"
              trackColor="rgba(255,255,255,0.18)"
            >
              <strong>{goalProgress}%</strong>
              <span>daily goal</span>
            </ProgressRing>
            <div className="hero-goal-copy">
              <span>Today’s focus</span>
              <strong>{formatMinutes(todayMinutes)}</strong>
              <small>of {formatMinutes(goal)} goal</small>
            </div>
          </div>
          {nextClass ? (
            <button type="button" className="hero-next-class" onClick={() => onNavigate('timetable')}>
              <span className="hero-next-icon">
                <Clock3 size={16} />
              </span>
              <span>
                <small>{currentClass ? 'In class now' : 'Next class'}</small>
                <strong>{nextClass.subjectId ? data.subjects.find((s) => s.id === nextClass.subjectId)?.name : 'Class'}</strong>
                <em>
                  {formatTime(nextClass.start)} · {nextClass.room}
                </em>
              </span>
              <ArrowRight size={16} />
            </button>
          ) : null}
        </div>
      </section>

      <div className="stats-grid">
        <StatCard
          icon={Timer}
          label="Focused today"
          value={formatMinutes(todayMinutes)}
          detail={`${goalProgress}% of goal`}
          tone="indigo"
          progress={goalProgress}
        />
        <StatCard
          icon={ListChecks}
          label="Open tasks"
          value={taskStats.pending}
          detail={taskStats.overdue > 0 ? `${taskStats.overdue} overdue` : `${taskStats.today} due today`}
          tone={taskStats.overdue > 0 ? 'rose' : 'amber'}
        />
        <StatCard
          icon={GraduationCap}
          label="Days to next exam"
          value={nextExamDays === null ? '—' : nextExamDays}
          detail={nextExam ? nextExam.title.split(' — ')[0] : 'No exams yet'}
          tone="violet"
        />
        <StatCard
          icon={Flame}
          label="Study streak"
          value={`${streak} day${streak === 1 ? '' : 's'}`}
          detail={streak > 2 ? 'You’re on a roll' : 'Build the habit'}
          tone="emerald"
        />
      </div>

      <div className="dashboard-columns">
        <div className="dashboard-main-col">
          <section className="card schedule-card">
            <div className="card-head">
              <div>
                <span className="card-eyebrow">TODAY</span>
                <h2>Class schedule</h2>
              </div>
              <button type="button" className="text-link" onClick={() => onNavigate('timetable')}>
                Full timetable <ArrowRight size={14} />
              </button>
            </div>
            {todayClasses.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No classes today"
                message="Enjoy the free space — or use it for a deep-work session."
                action={
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('timetable')}>
                    <Plus size={15} /> Add a class
                  </button>
                }
                compact
              />
            ) : (
              <div className="schedule-list">
                {todayClasses.map((entry, index) => {
                  const subject = data.subjects.find((item) => item.id === entry.subjectId)
                  const isCurrent =
                    timeToMinutes(entry.start) <= nowMinutes && timeToMinutes(entry.end) > nowMinutes
                  const isDone = timeToMinutes(entry.end) <= nowMinutes
                  return (
                    <div
                      className={`schedule-row ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
                      key={entry.id}
                    >
                      <div className="schedule-time">
                        <strong>{formatTime(entry.start)}</strong>
                        <span>{formatTime(entry.end)}</span>
                      </div>
                      <span className="schedule-line" style={{ background: subject?.color || '#6366f1' }} />
                      <div className="schedule-info">
                        <div className="schedule-title">
                          <h3>{subject?.name || 'Class'}</h3>
                          {isCurrent ? <span className="live-pill">In class</span> : null}
                        </div>
                        <p>
                          <MapPin size={13} /> {entry.room || 'Room TBA'}
                          <span className="dot-sep">·</span>
                          {subject?.faculty || 'Faculty TBA'}
                        </p>
                      </div>
                      <span className={`class-type type-${(entry.type || 'lecture').toLowerCase()}`}>{entry.type || 'Lecture'}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section className="card ai-preview-card">
            <div className="card-head">
              <div className="card-head-with-icon">
                <span className="ai-spark-icon">
                  <Sparkles size={17} />
                </span>
                <div>
                  <span className="card-eyebrow">SMARTSTUDY AI</span>
                  <h2>Your study plan</h2>
                </div>
              </div>
              <button type="button" className="text-link" onClick={() => onNavigate('planner')}>
                Open planner <ArrowRight size={14} />
              </button>
            </div>

            {planFocusItems.length === 0 ? (
              <div className="ai-empty">
                <div className="ai-empty-glow" />
                <div>
                  <h3>Let AI build your week</h3>
                  <p>
                    SmartStudy analyses your exams, assignments and free time, then creates a realistic
                    day-by-day revision plan.
                  </p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('planner')}>
                    <Sparkles size={15} /> Generate study plan
                  </button>
                </div>
              </div>
            ) : (
              <div className="ai-plan-preview">
                {planFocusItems.map((item) => (
                  <div className={`plan-preview-item ${item.done ? 'is-done' : ''}`} key={item.id}>
                    <span className="plan-preview-time">{formatTime(item.start)}</span>
                    <span className="plan-preview-dot" style={{ background: item.color }} />
                    <div className="plan-preview-copy">
                      <strong>{item.subject}</strong>
                      <p>{item.topic}</p>
                    </div>
                    <span className="plan-duration">{item.duration}m</span>
                    {item.done ? (
                      <span className="plan-done-pill">
                        <Check size={12} /> Done
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="icon-btn plan-play"
                        title="Start this focus session"
                        onClick={() => handleStartPlanItem(item)}
                      >
                        <Play size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      className={`task-check ${item.done ? 'is-checked' : ''}`}
                      onClick={() => togglePlanItem(item.id)}
                      aria-label={item.done ? 'Mark session incomplete' : 'Mark session complete'}
                    >
                      {item.done ? <Check size={12} strokeWidth={3} /> : null}
                    </button>
                  </div>
                ))}
                <p className="ai-plan-footnote">
                  <Sparkles size={13} /> {data.plan.insights?.[0] || 'Personalised from your deadlines and recent study time.'}
                </p>
              </div>
            )}
          </section>

          <section className="card chart-card">
            <div className="card-head">
              <div>
                <span className="card-eyebrow">LAST 7 DAYS</span>
                <h2>Focus momentum</h2>
              </div>
              <div className="chart-summary">
                <strong>{formatMinutes(weekMinutes)}</strong>
                <span>total focus</span>
              </div>
            </div>
            <AreaChart data={series} height={210} color="#6366f1" showAverage />
            <div className="chart-footer">
              <span>
                <TrendingUp size={14} /> {series.filter((day) => day.value > 0).length} active days this week
              </span>
              <button type="button" className="text-link" onClick={() => onNavigate('analytics')}>
                View analytics <ArrowRight size={14} />
              </button>
            </div>
          </section>
        </div>

        <div className="dashboard-side-col">
          {nextExam ? (
            <section className="exam-spotlight">
              <div className="exam-spotlight-top">
                <span className="exam-spotlight-label">
                  <GraduationCap size={15} /> Next exam
                </span>
                <span className="exam-type-pill">{nextExam.type}</span>
              </div>
              <h2>{nextExam.title}</h2>
              <p className="exam-spotlight-meta">
                {formatLongDate(nextExam.date)} · {formatTime(nextExam.time)} · {nextExam.room}
              </p>
              <Countdown date={nextExam.date} time={nextExam.time} />
              <div className="exam-readiness">
                <div className="exam-readiness-head">
                  <span>Exam readiness</span>
                  <strong>{nextExam.prep || 0}%</strong>
                </div>
                <div className="light-track">
                  <span style={{ width: `${nextExam.prep || 0}%` }} />
                </div>
              </div>
              <button type="button" className="btn btn-white btn-sm" onClick={() => onNavigate('exams')}>
                Open exam hub <ArrowRight size={14} />
              </button>
            </section>
          ) : (
            <section className="card">
              <EmptyState
                icon={GraduationCap}
                title="No upcoming exams"
                message="Add exam dates to unlock countdowns and smarter revision plans."
                action={
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('exams')}>
                    <Plus size={15} /> Add exam
                  </button>
                }
                compact
              />
            </section>
          )}

          <section className="card reminders-card">
            <div className="card-head">
              <div>
                <span className="card-eyebrow">ROUTINE</span>
                <h2>Today’s reminders</h2>
              </div>
              <button type="button" className="icon-btn" onClick={() => onNavigate('reminders')} aria-label="Manage reminders">
                <BellRing size={17} />
              </button>
            </div>
            {todayReminders.length === 0 ? (
              <p className="muted-text compact-copy">No reminders scheduled for today. Add a daily nudge to build your routine.</p>
            ) : (
              <ul className="reminder-mini-list">
                {todayReminders.slice(0, 4).map((reminder) => (
                  <li key={reminder.id} className={reminder.id === nextReminder?.id ? 'is-next' : ''}>
                    <span className="reminder-mini-time">{formatTime(reminder.time)}</span>
                    <span className={`reminder-dot tone-${reminder.tone || 'study'}`} />
                    <span className="reminder-mini-title">{reminder.title}</span>
                    {reminder.id === nextReminder?.id ? <span className="next-pill">Next</span> : null}
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className="text-link card-bottom-link" onClick={() => onNavigate('reminders')}>
              Manage daily reminders <ArrowRight size={14} />
            </button>
          </section>

          <section className="card tasks-mini-card">
            <div className="card-head">
              <div>
                <span className="card-eyebrow">DEADLINES</span>
                <h2>Tasks due soon</h2>
              </div>
              <span className="count-pill">{taskStats.pending}</span>
            </div>
            {pendingTasks.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="All caught up"
                message="No pending tasks. Take a moment to enjoy the clean slate."
                compact
              />
            ) : (
              <ul className="mini-task-list">
                {pendingTasks.slice(0, 4).map((task) => {
                  const overdue = daysUntil(task.due) < 0
                  return (
                    <li key={task.id}>
                      <TaskCheck task={task} onToggle={handleToggleTask} />
                      <div className="mini-task-copy">
                        <strong>{task.title}</strong>
                        <span style={{ color: overdue ? 'var(--danger)' : undefined }}>
                          {relativeDue(task.due)} · {data.subjects.find((s) => s.id === task.subjectId)?.name || 'General'}
                        </span>
                      </div>
                      <span className={`priority-dot priority-${task.priority}`} title={`${task.priority} priority`} />
                    </li>
                  )
                })}
              </ul>
            )}
            <button type="button" className="text-link card-bottom-link" onClick={() => onNavigate('tasks')}>
              View all tasks <ArrowRight size={14} />
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}
