import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Brain,
  CalendarDays,
  Check,
  Clock3,
  GraduationCap,
  Lightbulb,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useFocusTimer } from '../context/FocusContext'
import { useToast } from '../context/ToastContext'
import EmptyState from '../components/ui/EmptyState'
import ProgressRing from '../components/ui/ProgressRing'
import { generateStudyPlan, getPlanDays } from '../utils/planner'
import { getUpcomingExams, getTodayFocusMinutes } from '../utils/analytics'
import {
  daysUntil,
  formatDate,
  formatLongDate,
  formatMinutes,
  formatTime,
  getNowMinutes,
  timeToMinutes,
  todayKey,
} from '../utils/date'

const ANALYSIS_STEPS = [
  'Reading your timetable and free slots',
  'Scoring exam urgency and assignment weight',
  'Balancing subjects across the next 7 days',
  'Building focused, realistic study blocks',
]

function dayTitle(dateKeyValue) {
  const diff = daysUntil(dateKeyValue)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  return formatDate(dateKeyValue, { weekday: 'long', month: 'short', day: 'numeric' })
}

export default function StudyPlanner({ onNavigate }) {
  const { data, savePlan, togglePlanItem } = useApp()
  const { startSession } = useFocusTimer()
  const { push } = useToast()
  const [generating, setGenerating] = useState(false)
  const [step, setStep] = useState(0)
  const timers = useRef([])

  const plan = data.plan
  const planDays = useMemo(() => getPlanDays(plan), [plan])
  const today = todayKey()
  const totalMinutes = (plan.items || []).reduce((total, item) => total + item.duration, 0)
  const doneCount = (plan.items || []).filter((item) => item.done).length
  const completion = plan.items?.length ? Math.round((doneCount / plan.items.length) * 100) : 0
  const todayPlan = planDays.find((day) => day.date === today)
  const todayFocus = getTodayFocusMinutes(data.sessions)
  const goal = Number(data.preferences.dailyGoalMinutes) || 120
  const upcomingExams = getUpcomingExams(data.exams).slice(0, 3)
  const upcomingTasks = data.tasks.filter((task) => !task.completed)
  const nowMinutes = getNowMinutes()
  const nextSession = (todayPlan?.items || []).find(
    (item) => !item.done && timeToMinutes(item.start) + item.duration > nowMinutes,
  )

  useEffect(() => {
    return () => {
      timers.current.forEach((timer) => clearTimeout(timer))
    }
  }, [])

  function handleGenerate() {
    if (generating) return
    setGenerating(true)
    setStep(0)
    const nextPlan = generateStudyPlan(data, { horizon: 7 })

    timers.current.push(setTimeout(() => setStep(1), 400))
    timers.current.push(setTimeout(() => setStep(2), 900))
    timers.current.push(setTimeout(() => setStep(3), 1400))
    timers.current.push(
      setTimeout(() => {
        savePlan(nextPlan)
        setGenerating(false)
        setStep(4)
        push(
          nextPlan.items.length
            ? `Your 7-day plan is ready with ${nextPlan.items.length} focused blocks.`
            : 'Add a subject first, then generate a plan.',
          { title: 'SmartStudy AI', variant: nextPlan.items.length ? 'success' : 'error' },
        )
      }, 1900),
    )
  }

  function handleStart(item) {
    startSession({ subjectId: item.subjectId, minutes: item.duration })
    push(`${item.subject} session started — ${item.duration} minutes.`, { title: 'Focus mode on' })
    onNavigate('focus')
  }

  function handleToggle(item) {
    togglePlanItem(item.id)
    if (!item.done) {
      push(`${item.duration} minutes logged for ${item.subject}.`, { title: 'Session complete' })
    }
  }

  return (
    <div className="planner-page">
      <section className="ai-hero">
        <div className="ai-hero-grid" />
        <div className="ai-hero-orb ai-hero-orb-one" />
        <div className="ai-hero-orb ai-hero-orb-two" />
        <div className="ai-hero-copy">
          <span className="ai-pill">
            <Sparkles size={14} /> SmartStudy AI
          </span>
          <h2>Your week, intelligently planned.</h2>
          <p>
            The planner weighs exam dates, assignment deadlines, your class schedule and recent focus
            time to build a week you can actually follow.
          </p>
          <div className="ai-hero-actions">
            <button
              type="button"
              className="btn btn-hero-primary"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? <span className="spinner" /> : plan.generatedAt ? <RefreshCw size={16} /> : <Sparkles size={16} />}
              {generating ? 'Analysing your week…' : plan.generatedAt ? 'Regenerate my plan' : 'Generate my study plan'}
            </button>
            <span className="ai-hero-note">
              <Target size={14} /> Built around {data.preferences.weekdayHours}h weekday availability
            </span>
          </div>
        </div>

        <div className="ai-hero-side">
          {generating ? (
            <div className="ai-analysis">
              <div className="ai-analysis-head">
                <span className="ai-brain">
                  <Brain size={22} />
                </span>
                <div>
                  <strong>Analysing your planner</strong>
                  <span>{Math.min(100, Math.round((step / 4) * 100))}% complete</span>
                </div>
              </div>
              <div className="ai-analysis-bar">
                <span style={{ width: `${(step / 4) * 100}%` }} />
              </div>
              <ul className="ai-analysis-steps">
                {ANALYSIS_STEPS.map((label, index) => (
                  <li key={label} className={index < step ? 'is-done' : index === step ? 'is-active' : ''}>
                    <span>{index < step ? <Check size={12} /> : index + 1}</span>
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="ai-hero-stats">
              <div className="ai-hero-stat-card">
                <span className="ai-stat-icon tone-indigo"><GraduationCap size={17} /></span>
                <strong>{getUpcomingExams(data.exams).length}</strong>
                <span>exams considered</span>
              </div>
              <div className="ai-hero-stat-card">
                <span className="ai-stat-icon tone-amber"><CalendarDays size={17} /></span>
                <strong>{upcomingTasks.length}</strong>
                <span>open tasks</span>
              </div>
              <div className="ai-hero-stat-card wide">
                <span className="ai-stat-icon tone-emerald"><Clock3 size={17} /></span>
                <strong>{data.preferences.weekdayHours}h + {data.preferences.weekendHours}h</strong>
                <span>weekday + weekend availability</span>
              </div>
              <div className="ai-hero-chips">
                {data.subjects.slice(0, 5).map((subject) => (
                  <span key={subject.id} style={{ '--chip-color': subject.color }}>
                    <span style={{ background: subject.color }} />
                    {subject.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {plan.generatedAt && plan.insights?.length > 0 ? (
        <div className="ai-insights">
          {plan.insights.map((insight, index) => {
            const icons = [Brain, Target, Lightbulb]
            const Icon = icons[index % icons.length]
            return (
              <article className="ai-insight-card" key={insight}>
                <span className={`ai-insight-icon tone-${['indigo', 'violet', 'amber'][index % 3]}`}>
                  <Icon size={17} />
                </span>
                <p>{insight}</p>
              </article>
            )
          })}
        </div>
      ) : null}

      <div className="planner-columns">
        <section className="card plan-card">
          <div className="card-head">
            <div>
              <span className="card-eyebrow">YOUR PLAN</span>
              <h2>7-day study schedule</h2>
              {plan.generatedAt ? (
                <p className="card-subline">
                  Generated {formatDate(plan.generatedAt.slice(0, 10))} · {plan.items.length} blocks ·{' '}
                  {formatMinutes(totalMinutes)}
                </p>
              ) : (
                <p className="card-subline">Generate a plan to see your personalised week.</p>
              )}
            </div>
            {plan.items?.length ? (
              <div className="plan-progress-summary">
                <div className="plan-progress-ring">
                  <ProgressRing progress={completion / 100} size={54} stroke={5} color="var(--success)">
                    <strong>{completion}%</strong>
                  </ProgressRing>
                </div>
                <div>
                  <strong>{doneCount} of {plan.items.length}</strong>
                  <span>sessions done</span>
                </div>
              </div>
            ) : null}
          </div>

          {!plan.items?.length ? (
            <EmptyState
              icon={Sparkles}
              title={generating ? 'Building your plan…' : 'Your smart plan starts here'}
              message={
                data.subjects.length
                  ? 'SmartStudy AI will turn your deadlines into a balanced 7-day schedule with realistic focus blocks.'
                  : 'Add at least one subject in Settings, then generate a plan built around your real week.'
              }
              action={
                data.subjects.length ? (
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleGenerate} disabled={generating}>
                    <Sparkles size={15} /> {generating ? 'Analysing…' : 'Generate study plan'}
                  </button>
                ) : (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('settings')}>
                    Add subjects <ArrowRight size={14} />
                  </button>
                )
              }
            />
          ) : (
            <div className="plan-days">
              {planDays.map((day) => (
                <div className={`plan-day ${day.date === today ? 'is-today' : ''}`} key={day.date}>
                  <div className="plan-day-head">
                    <div className="plan-day-label">
                      <span className="plan-day-dot" />
                      <h3>{dayTitle(day.date)}</h3>
                      {day.date === today ? <span className="today-pill">Today</span> : null}
                    </div>
                    <span className="plan-day-minutes">{formatMinutes(day.minutes)}</span>
                  </div>
                  <div className="plan-sessions">
                    {day.items.map((item) => (
                      <div className={`plan-session ${item.done ? 'is-done' : ''}`} key={item.id}>
                        <div className="plan-session-time">
                          <strong>{formatTime(item.start)}</strong>
                          <span>{item.duration} min</span>
                        </div>
                        <span className="plan-session-line" style={{ background: item.color }} />
                        <div className="plan-session-main">
                          <div className="plan-session-title">
                            <strong>{item.subject}</strong>
                            <span className={`plan-type type-${item.type.toLowerCase().replace(/\s+/g, '-')}`}>{item.type}</span>
                          </div>
                          <p>{item.topic}</p>
                          <span className="plan-reason">
                            <Sparkles size={11} /> {item.reason}
                          </span>
                        </div>
                        <div className="plan-session-actions">
                          {!item.done ? (
                            <button type="button" className="btn btn-secondary btn-sm plan-start" onClick={() => handleStart(item)}>
                              <Play size={13} /> Start
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className={`task-check ${item.done ? 'is-checked' : ''}`}
                            onClick={() => handleToggle(item)}
                            aria-label={item.done ? 'Mark session incomplete' : 'Mark session complete'}
                          >
                            {item.done ? <Check size={12} strokeWidth={3} /> : null}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="planner-side">
          <section className="card plan-input-card">
            <div className="card-head">
              <div>
                <span className="card-eyebrow">INPUTS</span>
                <h2>What AI considered</h2>
              </div>
              <span className="ai-mini-badge"><Sparkles size={12} /> AI</span>
            </div>
            <ul className="input-list">
              <li>
                <span className="input-icon tone-indigo"><GraduationCap size={15} /></span>
                <div><strong>{getUpcomingExams(data.exams).length} upcoming exams</strong><span>Urgency and readiness shape priority.</span></div>
              </li>
              <li>
                <span className="input-icon tone-amber"><CalendarDays size={15} /></span>
                <div><strong>{upcomingTasks.length} open tasks</strong><span>Priorities and due dates earn extra time.</span></div>
              </li>
              <li>
                <span className="input-icon tone-emerald"><Clock3 size={15} /></span>
                <div><strong>{data.timetable.length} weekly classes</strong><span>Blocks are fitted around contact hours.</span></div>
              </li>
              <li>
                <span className="input-icon tone-violet"><TrendingUp size={15} /></span>
                <div><strong>Recent focus habits</strong><span>Subjects with less study time get a boost.</span></div>
              </li>
            </ul>
            <button type="button" className="text-link card-bottom-link" onClick={() => onNavigate('settings')}>
              <SlidersHorizontal size={14} /> Adjust availability
            </button>
          </section>

          <section className="card planner-focus-card">
            <div className="card-head">
              <div>
                <span className="card-eyebrow">TODAY</span>
                <h2>Focus goal</h2>
              </div>
              <span className="count-pill">{Math.round((todayFocus / goal) * 100)}%</span>
            </div>
            <div className="focus-goal-row">
              <ProgressRing progress={todayFocus / goal} size={86} stroke={7} color="#6366f1">
                <strong>{formatMinutes(todayFocus)}</strong>
              </ProgressRing>
              <div>
                <strong>{nextSession ? `Next: ${nextSession.subject}` : 'No session scheduled'}</strong>
                <span>
                  {nextSession
                    ? `${formatTime(nextSession.start)} · ${nextSession.topic}`
                    : 'Generate a plan or start a free focus session.'}
                </span>
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-full btn-sm" onClick={() => onNavigate('focus')}>
              <Play size={14} /> Open focus timer
            </button>
          </section>

          {upcomingExams.length ? (
            <section className="card priority-exams-card">
              <div className="card-head">
                <div>
                  <span className="card-eyebrow">PRIORITY</span>
                  <h2>Exam radar</h2>
                </div>
              </div>
              <ul className="priority-exam-list">
                {upcomingExams.map((exam) => {
                  const subject = data.subjects.find((item) => item.id === exam.subjectId)
                  const days = daysUntil(exam.date)
                  return (
                    <li key={exam.id}>
                      <span className="legend-dot" style={{ background: subject?.color }} />
                      <div>
                        <strong>{subject?.name || 'Exam'}</strong>
                        <span>{formatDate(exam.date)} · {days === 0 ? 'today' : `in ${days} days`}</span>
                      </div>
                      <span className="priority-exam-percent">{exam.prep || 0}%</span>
                    </li>
                  )
                })}
              </ul>
              <p className="muted-text planner-date-note">
                <CalendarDays size={12} /> Planning for {formatLongDate()}
              </p>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  )
}
