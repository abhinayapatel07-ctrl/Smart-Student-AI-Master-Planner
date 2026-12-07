import { Bell, Cloud, CloudOff, HardDrive, Menu, Moon, Pause, Sun } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useFocusTimer } from '../../context/FocusContext'
import { formatDurationClock } from '../../utils/date'
import { PAGE_META } from './navigation'

function initials(name = 'Student') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

const SYNC_META = {
  local: { label: 'Local demo', icon: HardDrive },
  saving: { label: 'Saving…', icon: Cloud },
  saved: { label: 'Cloud synced', icon: Cloud },
  error: { label: 'Sync issue', icon: CloudOff },
  idle: { label: 'Cloud', icon: Cloud },
}

export default function Topbar({ page, onOpenNav, onNavigate }) {
  const { data, activeUser, isDemo, syncStatus, saveProfile } = useApp()
  const timer = useFocusTimer()
  const meta = PAGE_META[page] || PAGE_META.dashboard
  const todayReminders = data.reminders.filter(
    (reminder) => reminder.enabled && reminder.days.includes(new Date().getDay()),
  ).length
  const theme = data.profile.theme || 'light'
  const sync = SYNC_META[syncStatus] || SYNC_META.local
  const SyncIcon = isDemo ? HardDrive : sync.icon

  function toggleTheme() {
    saveProfile({ theme: theme === 'dark' ? 'light' : 'dark' })
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="icon-btn mobile-menu" onClick={onOpenNav} aria-label="Open navigation">
          <Menu size={20} />
        </button>
        <div className="topbar-heading">
          <p className="topbar-eyebrow">SmartStudy workspace</p>
          <h1>{meta.title}</h1>
          <p className="topbar-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="topbar-actions">
        {timer.running ? (
          <button type="button" className="timer-chip" onClick={() => onNavigate('focus')} title="Open focus timer">
            <span className="timer-chip-dot" />
            <span>{formatDurationClock(timer.secondsLeft)}</span>
            <Pause size={12} />
          </button>
        ) : null}

        <span className={`sync-pill ${isDemo ? 'is-local' : syncStatus}`} title={isDemo ? 'Saved on this device' : 'Firebase sync status'}>
          <SyncIcon size={13} />
          <span>{isDemo ? 'Local' : sync.label}</span>
        </span>

        <button
          type="button"
          className="icon-btn topbar-icon"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <button
          type="button"
          className="icon-btn topbar-icon notification-btn"
          onClick={() => onNavigate('reminders')}
          aria-label={`${todayReminders} reminders today`}
          title="Daily reminders"
        >
          <Bell size={18} />
          {todayReminders > 0 ? <span className="notification-dot" /> : null}
        </button>

        <button type="button" className="topbar-profile" onClick={() => onNavigate('settings')}>
          <span className="avatar" style={{ background: data.profile.avatarColor || '#5b5bd6' }}>
            {initials(data.profile.name || activeUser?.displayName)}
          </span>
          <span className="topbar-profile-copy">
            <strong>{data.profile.name || activeUser?.displayName || 'Student'}</strong>
            <small>{data.profile.year || data.profile.course || 'Student'}</small>
          </span>
        </button>
      </div>
    </header>
  )
}
