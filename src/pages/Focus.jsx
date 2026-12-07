import { useMemo } from 'react'
import {
  BarChart3,
  Check,
  Coffee,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  SkipForward,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useFocusTimer } from '../context/FocusContext'
import { useToast } from '../context/ToastContext'
import ProgressRing from '../components/ui/ProgressRing'
import { getStudyStreak, getTodayFocusMinutes, getTodaySessions, getWeeklySummary } from '../utils/analytics'
import { formatDurationClock, formatMinutes, formatTime, todayKey } from '../utils/date'

const MODE_META = {
  focus: {
    label: 'Focus',
    caption: 'Deep, single-task work',
    color: '#6366f1',
    icon: Timer,
  },
  short: {
    label: 'Short break',
    caption: 'Step away and reset',
    color: '#14b8a6',
    icon: Coffee,
  },
  long: {
    label: 'Long break',
    caption: 'Recharge properly',
    color: '#f59e0b',
    icon: Sparkles,
  },
}

export default function Focus({ onNavigate }) {
  const { data, savePreferences } = useApp()
  const timer = useFocusTimer()
  const { push } = useToast()
  const meta = MODE_META[timer.mode]
  const todayFocus = getTodayFocusMinutes(data.sessions)
  const todaySessions = getTodaySessions(data.sessions)
  const goal = Number(data.preferences.dailyGoalMinutes) || 120
  const streak = getStudyStreak(data.sessions)
  const weekly = getWeeklySummary(data.sessions, data.subjects)
  const selectedSubject = data.subjects.find((subject) => subject.id === timer.subjectId)

  const recentSessions = useMemo(
    () =>
      [...data.sessions]
        .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''))
        .slice(0, 6),
    [data.sessions],
  )

  const totalRounds = Number(data.preferences.longBreakAfter) || 4
  const sessionComplete = timer.secondsLeft === 0

  function handlePrimary() {
    if (timer.running) {
      timer.pause()
      return
    }
    timer.start()
    if (timer.mode === 'focus') {
      push('Focus session started. Put the phone in another room.', { title: 'You’re in focus mode' })
    }
  }

  function handleSkip() {
    timer.skip()
    push('Timer skipped.', { variant: 'info' })
  }

  function toggleSound() {
    const next = data.preferences.sound === false
    savePreferences({ sound: next })
    push(`Completion sound ${next ? 'enabled' : 'muted'}.`, { variant: 'info' })
  }

  return (
    <div className="focus-page">
      <section className="page-toolbar card">
        <div className="toolbar-info">
          <span className="toolbar-icon tone-indigo">
            <Timer size={20} />
          </span>
          <div>
            <h2>Pomodoro focus room</h2>
            <p>
              {timer.running
                ? `${timer.modeLabel} in progress · ${formatDurationClock(timer.secondsLeft)} left`
                : `${data.preferences.focusLength}-minute focus · ${data.preferences.shortBreak}-minute short break`}
            </p>
          </div>
        </div>
        <div className="toolbar-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={toggleSound}>
            {data.preferences.sound === false ? <VolumeX size={15} /> : <Volume2 size={15} />}
            {data.preferences.sound === false ? 'Sound off' : 'Sound on'}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('settings')}>
            <Settings2 size={15} /> Timer settings
          </button>
        </div>
      </section>

      <div className="focus-layout">
        <section className={`focus-timer-card mode-${timer.mode}`}>
          <div className="timer-glow" style={{ background: meta.color }} />
          <div className="focus-mode-tabs" role="tablist" aria-label="Timer mode">
            {Object.entries(MODE_META).map(([key, value]) => {
              const Icon = value.icon
              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={timer.mode === key}
                  key={key}
                  className={timer.mode === key ? 'is-active' : ''}
                  onClick={() => timer.setMode(key)}
                  style={{ '--mode-color': value.color }}
                >
                  <Icon size={15} />
                  {value.label}
                  <span>{timer.durations[key]}m</span>
                </button>
              )
            })}
          </div>

          <label className="timer-subject">
            <span>Studying</span>
            <select value={timer.subjectId} onChange={(event) => timer.setSubjectId(event.target.value)}>
              <option value="">General study</option>
              {data.subjects.map((subject) => (
                <option value={subject.id} key={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>

          <div className="timer-stage">
            <ProgressRing
              progress={timer.progress}
              size={292}
              stroke={12}
              color={meta.color}
              trackColor="var(--surface-soft)"
              label={`${timer.modeLabel} timer`}
            >
              <span className="timer-mode-caption">{meta.caption}</span>
              <strong className="timer-clock">{formatDurationClock(timer.secondsLeft)}</strong>
              <span className="timer-rounds">
                {timer.mode === 'focus' ? `Round ${timer.roundsDone + 1} of ${totalRounds}` : 'Recovery time'}
              </span>
            </ProgressRing>
            <span className={`timer-status ${timer.running ? 'is-running' : ''}`}>
              <span />
              {timer.running ? 'Session running' : sessionComplete ? 'Session complete' : 'Ready when you are'}
            </span>
          </div>

          <div className="timer-controls">
            <button type="button" className="btn btn-secondary timer-secondary" onClick={timer.reset} aria-label="Reset timer">
              <RotateCcw size={17} />
            </button>
            <button type="button" className="btn btn-primary timer-primary" onClick={handlePrimary}>
              {timer.running ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}
              {timer.running ? 'Pause' : sessionComplete ? 'Start again' : 'Start focus'}
            </button>
            <button type="button" className="btn btn-secondary timer-secondary" onClick={handleSkip} aria-label="Skip to next mode">
              <SkipForward size={17} />
            </button>
          </div>

          <div className="timer-round-dots" aria-label={`${timer.roundsDone} of ${totalRounds} rounds complete`}>
            {Array.from({ length: totalRounds }, (_, index) => (
              <span key={index} className={index < timer.roundsDone ? 'is-filled' : ''} />
            ))}
            <em>
              {timer.roundsDone}/{totalRounds} rounds before a long break
            </em>
          </div>

          <p className="timer-caption">
            <Check size={13} /> Completed focus sessions are saved to analytics automatically.
          </p>
        </section>

        <aside className="focus-side">
          <section className="card focus-goal-card">
            <div className="card-head">
              <div>
                <span className="card-eyebrow">TODAY</span>
                <h2>Your focus stats</h2>
              </div>
              <span className="count-pill">{Math.min(999, Math.round((todayFocus / goal) * 100))}%</span>
            </div>
            <div className="focus-stat-top">
              <ProgressRing progress={todayFocus / goal} size={96} stroke={8} color="#6366f1">
                <strong>{formatMinutes(todayFocus)}</strong>
                <span>focused</span>
              </ProgressRing>
              <div className="focus-stat-copy">
                <span>Daily goal</span>
                <strong>{formatMinutes(goal)}</strong>
                <small>{Math.max(0, goal - todayFocus)} min remaining</small>
              </div>
            </div>
            <div className="focus-mini-stats">
              <div>
                <span className="focus-mini-icon tone-indigo"><Timer size={15} /></span>
                <strong>{todaySessions.length}</strong>
                <span>sessions today</span>
              </div>
              <div>
                <span className="focus-mini-icon tone-amber"><Flame size={15} /></span>
                <strong>{streak}</strong>
                <span>day streak</span>
              </div>
              <div>
                <span className="focus-mini-icon tone-emerald"><BarChart3 size={15} /></span>
                <strong>{formatMinutes(weekly.totalMinutes)}</strong>
                <span>this week</span>
              </div>
            </div>
            {selectedSubject ? (
              <p className="focus-current-subject">
                <span className="legend-dot" style={{ background: selectedSubject.color }} />
                Today’s intention: <strong>{selectedSubject.name}</strong>
              </p>
            ) : null}
          </section>

          <section className="card recent-sessions-card">
            <div className="card-head">
              <div>
                <span className="card-eyebrow">HISTORY</span>
                <h2>Recent sessions</h2>
              </div>
              <button type="button" className="text-link" onClick={() => onNavigate('analytics')}>
                Analytics
              </button>
            </div>
            {recentSessions.length === 0 ? (
              <p className="muted-text compact-copy">Your completed focus sessions will appear here.</p>
            ) : (
              <ul className="session-list">
                {recentSessions.map((session) => {
                  const subject = data.subjects.find((item) => item.id === session.subjectId)
                  return (
                    <li key={session.id}>
                      <span className="session-dot" style={{ background: subject?.color || '#94a3b8' }} />
                      <div>
                        <strong>{subject?.name || 'General study'}</strong>
                        <span>
                          {session.date === todayKey()
                            ? formatTime(
                                (() => {
                                  const date = new Date(session.completedAt)
                                  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
                                })(),
                              )
                            : session.date}
                          {session.mode === 'plan' ? ' · from AI plan' : ''}
                        </span>
                      </div>
                      <span className="session-minutes">{session.minutes}m</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="focus-tip-card">
            <span className="focus-tip-icon"><Sparkles size={18} /></span>
            <div>
              <strong>One thing at a time.</strong>
              <p>
                Put your phone out of reach, close extra tabs, and give this one session your full
                attention. The break will feel earned.
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
