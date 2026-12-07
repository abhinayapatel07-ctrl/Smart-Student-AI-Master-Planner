import { useEffect, useMemo, useState } from 'react'
import {
  BellRing,
  BellOff,
  CalendarDays,
  Check,
  Clock3,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import { WEEK_DAYS, formatTime, todayKey } from '../utils/date'

const TONES = [
  { value: 'study', label: 'Study' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'wellness', label: 'Wellness' },
  { value: 'planning', label: 'Planning' },
]

function daysLabel(days = []) {
  if (days.length === 7) return 'Every day'
  if (days.length === 5 && [1, 2, 3, 4, 5].every((day) => days.includes(day))) return 'Weekdays'
  if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends'
  return WEEK_DAYS.filter((day) => days.includes(day.value))
    .map((day) => day.label)
    .join(', ')
}

function ReminderModal({ reminder, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(() =>
    reminder
      ? { ...reminder }
      : {
          title: '',
          time: '17:00',
          days: [1, 2, 3, 4, 5],
          tone: 'study',
          enabled: true,
        },
  )
  const [error, setError] = useState('')
  const isEditing = Boolean(reminder?.id)

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function toggleDay(value) {
    setForm((current) => ({
      ...current,
      days: current.days.includes(value)
        ? current.days.filter((day) => day !== value)
        : [...current.days, value].sort(),
    }))
  }

  function submit(event) {
    event.preventDefault()
    if (!form.title.trim()) {
      setError('Give your reminder a clear title.')
      return
    }
    if (form.days.length === 0) {
      setError('Pick at least one day for this reminder.')
      return
    }
    onSave({ ...form, title: form.title.trim(), id: reminder?.id })
    onClose()
  }

  return (
    <Modal
      title={isEditing ? 'Edit reminder' : 'Add a daily reminder'}
      subtitle="Small nudges make big routines. Choose when you want a gentle push."
      onClose={onClose}
      footer={
        <div className="modal-footer-split">
          {isEditing ? (
            <button type="button" className="btn btn-ghost btn-danger-text" onClick={() => onDelete(reminder)}>
              <Trash2 size={15} /> Delete
            </button>
          ) : (
            <span />
          )}
          <div className="modal-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" form="reminder-form" className="btn btn-primary">
              {isEditing ? 'Save changes' : 'Add reminder'}
            </button>
          </div>
        </div>
      }
    >
      <form id="reminder-form" className="form-grid" onSubmit={submit}>
        <label className="field field-full">
          <span>Reminder</span>
          <input
            type="text"
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            placeholder="e.g. Review flashcards for 15 minutes"
            autoFocus
            required
          />
        </label>

        <label className="field">
          <span>Time</span>
          <input type="time" value={form.time} onChange={(event) => update('time', event.target.value)} required />
        </label>

        <label className="field">
          <span>Category</span>
          <select value={form.tone} onChange={(event) => update('tone', event.target.value)}>
            {TONES.map((tone) => (
              <option value={tone.value} key={tone.value}>{tone.label}</option>
            ))}
          </select>
        </label>

        <div className="field field-full">
          <span>Repeat on</span>
          <div className="day-picker">
            {WEEK_DAYS.map((day) => (
              <button
                type="button"
                key={day.value}
                className={form.days.includes(day.value) ? 'is-selected' : ''}
                onClick={() => toggleDay(day.value)}
                aria-pressed={form.days.includes(day.value)}
              >
                {day.label}
              </button>
            ))}
          </div>
        </div>

        <label className="field field-full switch-field">
          <span>
            <strong>Reminder enabled</strong>
            <small>Turn this off to pause without deleting it.</small>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={form.enabled}
            className={`switch ${form.enabled ? 'is-on' : ''}`}
            onClick={() => update('enabled', !form.enabled)}
          >
            <span />
          </button>
        </label>

        {error ? <p className="form-error field-full">{error}</p> : null}
      </form>
    </Modal>
  )
}

export default function Reminders() {
  const { data, saveReminder, deleteReminder, toggleReminder } = useApp()
  const { push } = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [permission, setPermission] = useState(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  )

  const today = new Date()
  const weekday = today.getDay()
  const nowTime = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`
  const todayReminders = data.reminders
    .filter((reminder) => reminder.days.includes(weekday))
    .sort((a, b) => a.time.localeCompare(b.time))
  const activeCount = data.reminders.filter((reminder) => reminder.enabled).length
  const nextReminder = todayReminders
    .filter((reminder) => reminder.enabled && reminder.time >= nowTime)
    .sort((a, b) => a.time.localeCompare(b.time))[0]

  const weekRhythm = useMemo(
    () =>
      WEEK_DAYS.map((day) => {
        const items = data.reminders.filter((reminder) => reminder.enabled && reminder.days.includes(day.value))
        return { ...day, count: items.length, isToday: day.value === weekday }
      }),
    [data.reminders, weekday],
  )
  const maxRhythm = Math.max(...weekRhythm.map((day) => day.count), 1)

  function openNew() {
    setEditing(null)
    setModalOpen(true)
  }

  function openEdit(reminder) {
    setEditing(reminder)
    setModalOpen(true)
  }

  async function requestNotifications() {
    if (typeof Notification === 'undefined') {
      push('This browser does not support notifications.', { variant: 'error' })
      return
    }
    const result = await Notification.requestPermission()
    setPermission(result)
    if (result === 'granted') {
      push('Browser notifications enabled. Keep this tab open to receive reminders.', { title: 'Notifications on' })
      new Notification('SmartStudy AI', { body: 'Notifications are working. We’ll nudge you at the right time.' })
    } else {
      push('Notifications were not enabled. In-app reminders will still work.', { variant: 'info' })
    }
  }

  function sendTest() {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      push('Enable browser notifications first.', { variant: 'error' })
      return
    }
    new Notification('SmartStudy reminder', { body: 'This is what your daily nudges will look like.' })
    push('Test notification sent.', { variant: 'info' })
  }

  return (
    <div className="reminders-page">
      <section className="page-toolbar card">
        <div className="toolbar-info">
          <span className="toolbar-icon tone-amber">
            <BellRing size={20} />
          </span>
          <div>
            <h2>Daily rhythm</h2>
            <p>
              {activeCount} active reminder{activeCount === 1 ? '' : 's'} · {todayReminders.length} scheduled today
              {nextReminder ? ` · next at ${formatTime(nextReminder.time)}` : ''}
            </p>
          </div>
        </div>
        <div className="toolbar-actions">
          <button type="button" className="btn btn-secondary" onClick={requestNotifications}>
            {permission === 'granted' ? <BellRing size={16} /> : <BellOff size={16} />}
            {permission === 'granted' ? 'Notifications enabled' : 'Enable notifications'}
          </button>
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={16} /> Add reminder
          </button>
        </div>
      </section>

      <div className="reminder-stats-grid">
        <article className="card reminder-stat">
          <span className="reminder-stat-icon tone-indigo"><CalendarDays size={18} /></span>
          <div><span>Today</span><strong>{todayReminders.length}</strong><small>nudges scheduled</small></div>
        </article>
        <article className="card reminder-stat">
          <span className="reminder-stat-icon tone-emerald"><BellRing size={18} /></span>
          <div><span>Active</span><strong>{activeCount}</strong><small>repeating reminders</small></div>
        </article>
        <article className="card reminder-stat">
          <span className="reminder-stat-icon tone-amber"><Clock3 size={18} /></span>
          <div>
            <span>Next up</span>
            <strong>{nextReminder ? formatTime(nextReminder.time) : '—'}</strong>
            <small>{nextReminder ? nextReminder.title : 'Nothing else today'}</small>
          </div>
        </article>
        <article className="card reminder-stat">
          <span className="reminder-stat-icon tone-violet"><Send size={18} /></span>
          <div>
            <span>Browser alerts</span>
            <strong className="reminder-permission">{permission === 'granted' ? 'On' : permission === 'denied' ? 'Blocked' : 'Off'}</strong>
            <small>
              {permission === 'granted' ? (
                <button type="button" className="inline-link" onClick={sendTest}>Send a test</button>
              ) : permission === 'denied' ? 'Allow in browser settings' : 'Enable to get nudges'}
            </small>
          </div>
        </article>
      </div>

      <div className="reminders-layout">
        <div className="reminders-main">
          <section className="card today-reminders-card">
            <div className="card-head">
              <div>
                <span className="card-eyebrow">TODAY · {today.toLocaleDateString('en-US', { weekday: 'long' })}</span>
                <h2>Your daily timeline</h2>
              </div>
              <span className="count-pill">{todayReminders.length}</span>
            </div>
            {todayReminders.length === 0 ? (
              <EmptyState
                icon={BellRing}
                title="No reminders today"
                message="Add a gentle nudge for revision, deadlines or a well-deserved break."
                action={<button type="button" className="btn btn-secondary btn-sm" onClick={openNew}><Plus size={15} /> Add reminder</button>}
                compact
              />
            ) : (
              <div className="today-timeline">
                {todayReminders.map((reminder) => {
                  const isPast = reminder.time < nowTime
                  const isNext = reminder.id === nextReminder?.id
                  return (
                    <div
                      className={`today-reminder ${reminder.enabled ? '' : 'is-disabled'} ${isPast ? 'is-past' : ''} ${isNext ? 'is-next' : ''}`}
                      key={reminder.id}
                    >
                      <span className="today-reminder-time">{formatTime(reminder.time)}</span>
                      <span className={`today-reminder-line tone-${reminder.tone}`}>
                        <span />
                      </span>
                      <div className="today-reminder-copy">
                        <strong>{reminder.title}</strong>
                        <span>
                          {TONES.find((tone) => tone.value === reminder.tone)?.label} · {daysLabel(reminder.days)}
                          {reminder.enabled ? '' : ' · paused'}
                        </span>
                      </div>
                      {isNext ? <span className="next-pill">Next</span> : isPast && reminder.enabled ? <span className="done-pill"><Check size={11} /> Passed</span> : null}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={reminder.enabled}
                        className={`switch ${reminder.enabled ? 'is-on' : ''}`}
                        onClick={() => toggleReminder(reminder.id)}
                        aria-label={`${reminder.enabled ? 'Pause' : 'Enable'} ${reminder.title}`}
                      >
                        <span />
                      </button>
                      <button type="button" className="icon-btn" onClick={() => openEdit(reminder)} aria-label="Edit reminder">
                        <Pencil size={14} />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section className="card all-reminders-card">
            <div className="card-head">
              <div>
                <span className="card-eyebrow">ROUTINES</span>
                <h2>All reminders</h2>
              </div>
              <button type="button" className="text-link" onClick={openNew}>
                <Plus size={14} /> New reminder
              </button>
            </div>
            {data.reminders.length === 0 ? (
              <EmptyState
                icon={BellRing}
                title="Your routine is a blank page"
                message="Create a reminder for morning revision, deadline check-ins or an evening reset."
                action={<button type="button" className="btn btn-primary btn-sm" onClick={openNew}><Plus size={15} /> Create reminder</button>}
                compact
              />
            ) : (
              <ul className="all-reminder-list">
                {[...data.reminders]
                  .sort((a, b) => a.time.localeCompare(b.time))
                  .map((reminder) => (
                    <li key={reminder.id} className={reminder.enabled ? '' : 'is-disabled'}>
                      <span className={`reminder-tone-dot tone-${reminder.tone}`} />
                      <span className="all-reminder-time">{formatTime(reminder.time)}</span>
                      <div className="all-reminder-copy">
                        <strong>{reminder.title}</strong>
                        <span>{daysLabel(reminder.days)}</span>
                      </div>
                      <span className={`reminder-status-pill ${reminder.enabled ? 'is-active' : ''}`}>
                        {reminder.enabled ? 'Active' : 'Paused'}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={reminder.enabled}
                        className={`switch ${reminder.enabled ? 'is-on' : ''}`}
                        onClick={() => toggleReminder(reminder.id)}
                        aria-label={`${reminder.enabled ? 'Pause' : 'Enable'} ${reminder.title}`}
                      >
                        <span />
                      </button>
                      <button type="button" className="icon-btn" onClick={() => openEdit(reminder)} aria-label="Edit reminder">
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="icon-btn icon-btn-danger" onClick={() => setDeleteTarget(reminder)} aria-label="Delete reminder">
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="reminders-side">
          <section className="card rhythm-card">
            <div className="card-head">
              <div>
                <span className="card-eyebrow">WEEKLY RHYTHM</span>
                <h2>Routine load</h2>
              </div>
            </div>
            <div className="rhythm-chart">
              {weekRhythm.map((day) => (
                <div className={`rhythm-col ${day.isToday ? 'is-today' : ''}`} key={day.value}>
                  <div className="rhythm-bar-area">
                    <span style={{ height: `${Math.max(8, (day.count / maxRhythm) * 100)}%` }} title={`${day.count} reminders`} />
                  </div>
                  <strong>{day.count}</strong>
                  <small>{day.label}</small>
                </div>
              ))}
            </div>
            <p className="muted-text">A balanced routine leaves room for rest, not just productivity.</p>
          </section>

          <section className="card notification-card">
            <div className="notification-card-icon">
              <BellRing size={20} />
            </div>
            <h3>Stay in the loop</h3>
            <p>
              Browser notifications appear while SmartStudy is open in a tab. In-app reminders always
              appear in the corner, even if notifications are off.
            </p>
            <button
              type="button"
              className={`btn ${permission === 'granted' ? 'btn-secondary' : 'btn-primary'} btn-full btn-sm`}
              onClick={permission === 'granted' ? sendTest : requestNotifications}
            >
              {permission === 'granted' ? <Send size={14} /> : <BellRing size={14} />}
              {permission === 'granted' ? 'Send a test notification' : 'Enable browser alerts'}
            </button>
            <span className="notification-status">
              Status: <strong>{permission === 'unsupported' ? 'Not supported' : permission}</strong>
            </span>
          </section>

          <section className="reminder-tip">
            <Sparkles size={18} />
            <div>
              <strong>Make reminders specific.</strong>
              <p>“Review 10 flashcards” beats “study” — a clear action is much easier to start.</p>
            </div>
          </section>
        </aside>
      </div>

      {modalOpen ? (
        <ReminderModal
          reminder={editing}
          onClose={() => setModalOpen(false)}
          onSave={(reminder) => {
            saveReminder(reminder)
            push(reminder.id ? 'Reminder updated.' : 'Reminder added to your routine.', { title: 'Reminder saved' })
          }}
          onDelete={setDeleteTarget}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete this reminder?"
          message={`“${deleteTarget.title}” will stop appearing in your daily routine.`}
          confirmLabel="Delete reminder"
          onConfirm={() => {
            deleteReminder(deleteTarget.id)
            setModalOpen(false)
            push('Reminder deleted.', { variant: 'info' })
          }}
          onClose={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  )
}
