import { Flame, GraduationCap, Sparkles, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { NAV_GROUPS } from './navigation'
import { getStudyStreak, getTodayFocusMinutes, getUpcomingExams } from '../../utils/analytics'
import { formatLongDate, formatMinutes } from '../../utils/date'

function initials(name = 'Student') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export default function Sidebar({ activePage, onNavigate, open, onClose }) {
  const { data, activeUser, isDemo, syncStatus } = useApp()
  const today = new Date()
  const streak = getStudyStreak(data.sessions)
  const todayMinutes = getTodayFocusMinutes(data.sessions)
  const goal = Number(data.preferences.dailyGoalMinutes) || 120
  const upcomingExams = getUpcomingExams(data.exams).length
  const pendingTasks = data.tasks.filter((task) => !task.completed).length
  const todayPlan = (data.plan.items || []).filter((item) => !item.done).length
  const todayReminders = data.reminders.filter(
    (reminder) => reminder.enabled && reminder.days.includes(today.getDay()),
  ).length

  const badgeValues = {
    tasks: pendingTasks,
    exams: upcomingExams,
    reminders: todayReminders,
    ai: todayPlan,
  }

  return (
    <>
      <button
        type="button"
        className={`sidebar-scrim ${open ? 'is-visible' : ''}`}
        aria-label="Close navigation"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
      />
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="sidebar-top">
          <div className="brand">
            <span className="brand-mark">
              <Sparkles size={20} />
            </span>
            <div className="brand-copy">
              <strong>
                SmartStudy <span>AI</span>
              </strong>
              <small>Student Master Planner</small>
            </div>
          </div>
          <button type="button" className="icon-btn sidebar-close" onClick={onClose} aria-label="Close navigation">
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-date">
          <span className="sidebar-date-dot" />
          {formatLongDate()}
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-group-label">{group.label}</p>
              {group.items.map((item) => {
                const Icon = item.icon
                const badge = item.badge ? badgeValues[item.badge] : 0
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`nav-item ${activePage === item.id ? 'is-active' : ''}`}
                    onClick={() => onNavigate(item.id)}
                    aria-current={activePage === item.id ? 'page' : undefined}
                  >
                    <span className="nav-icon">
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <span className="nav-label">{item.label}</span>
                    {item.badge === 'ai' ? (
                      <span className="nav-ai-dot" title="AI plan ready" />
                    ) : badge > 0 ? (
                      <span className="nav-badge">{badge > 99 ? '99+' : badge}</span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="streak-card">
            <div className="streak-card-head">
              <span className="streak-flame">
                <Flame size={17} />
              </span>
              <div>
                <strong>{streak > 0 ? `${streak}-day streak` : 'Start your streak'}</strong>
                <small>{streak > 0 ? 'Consistency compounds.' : 'One focus session is all it takes.'}</small>
              </div>
            </div>
            <div className="streak-progress">
              <span style={{ width: `${Math.min(100, Math.round((todayMinutes / goal) * 100))}%` }} />
            </div>
            <p>
              {formatMinutes(todayMinutes)} <span>/ {formatMinutes(goal)} today</span>
            </p>
          </div>

          <button type="button" className="sidebar-user" onClick={() => onNavigate('settings')}>
            <span className="avatar avatar-sm" style={{ background: data.profile.avatarColor || '#5b5bd6' }}>
              {initials(data.profile.name || activeUser?.displayName)}
            </span>
            <span className="sidebar-user-copy">
              <strong>{data.profile.name || activeUser?.displayName || 'Student'}</strong>
              <small>
                {isDemo ? 'Demo workspace' : syncStatus === 'saved' ? 'Cloud synced' : 'Firebase account'}
              </small>
            </span>
            <span className="sidebar-user-status" title={isDemo ? 'Local demo mode' : 'Connected to Firebase'} />
          </button>
        </div>
      </aside>
    </>
  )
}
