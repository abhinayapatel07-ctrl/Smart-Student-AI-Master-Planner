import { useMemo, useState } from 'react'
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  Plus,
  Trash2,
  UserRound,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { WEEK_DAYS, formatDate, formatTime, getNowMinutes, getWeekDates, timeToMinutes } from '../utils/date'

const START_HOUR = 8
const END_HOUR = 21
const HOUR_HEIGHT = 64
const TYPES = ['Lecture', 'Lab', 'Tutorial', 'Seminar']

function emptyForm(subjects, day) {
  return {
    subjectId: subjects[0]?.id || '',
    day,
    start: '09:00',
    end: '10:30',
    room: '',
    type: 'Lecture',
  }
}

function ClassModal({ entry, subjects, onClose, onSave, onDelete }) {
  const { data } = useApp()
  const [form, setForm] = useState(() =>
    entry
      ? { ...entry }
      : {
          ...emptyForm(subjects, data.timetable.length ? new Date().getDay() : 1),
          ...(new Date().getDay() === 0 ? { day: 1 } : {}),
        },
  )
  const [error, setError] = useState('')
  const isEditing = Boolean(entry?.id)

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!form.subjectId) {
      setError('Choose a subject for this class.')
      return
    }
    if (timeToMinutes(form.end) <= timeToMinutes(form.start)) {
      setError('End time must be after the start time.')
      return
    }
    const conflict = data.timetable.find(
      (item) =>
        item.id !== entry?.id &&
        Number(item.day) === Number(form.day) &&
        timeToMinutes(form.start) < timeToMinutes(item.end) &&
        timeToMinutes(form.end) > timeToMinutes(item.start),
    )
    if (conflict) {
      const subject = subjects.find((item) => item.id === conflict.subjectId)
      setError(`This overlaps with ${subject?.name || 'another class'} (${formatTime(conflict.start)}–${formatTime(conflict.end)}).`)
      return
    }
    onSave({
      ...form,
      day: Number(form.day),
      id: entry?.id,
    })
    onClose()
  }

  return (
    <Modal
      title={isEditing ? 'Edit class' : 'Add a class'}
      subtitle={isEditing ? 'Update the details for this weekly class.' : 'Classes repeat every week in your timetable.'}
      onClose={onClose}
      footer={
        <div className="modal-footer-split">
          {isEditing ? (
            <button type="button" className="btn btn-ghost btn-danger-text" onClick={() => onDelete(entry)}>
              <Trash2 size={15} /> Delete
            </button>
          ) : (
            <span />
          )}
          <div className="modal-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" form="class-form" className="btn btn-primary">
              {isEditing ? 'Save changes' : 'Add class'}
            </button>
          </div>
        </div>
      }
    >
      <form id="class-form" className="form-grid" onSubmit={handleSubmit}>
        <label className="field field-full">
          <span>Subject</span>
          <select value={form.subjectId} onChange={(event) => update('subjectId', event.target.value)} required>
            <option value="" disabled>
              Select a subject
            </option>
            {subjects.map((subject) => (
              <option value={subject.id} key={subject.id}>
                {subject.name} {subject.code ? `(${subject.code})` : ''}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Day</span>
          <select value={form.day} onChange={(event) => update('day', Number(event.target.value))}>
            {WEEK_DAYS.map((day) => (
              <option value={day.value} key={day.value}>
                {day.long}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Class type</span>
          <select value={form.type} onChange={(event) => update('type', event.target.value)}>
            {TYPES.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Start time</span>
          <input type="time" value={form.start} onChange={(event) => update('start', event.target.value)} required />
        </label>

        <label className="field">
          <span>End time</span>
          <input type="time" value={form.end} onChange={(event) => update('end', event.target.value)} required />
        </label>

        <label className="field field-full">
          <span>Room / location</span>
          <input
            type="text"
            value={form.room}
            onChange={(event) => update('room', event.target.value)}
            placeholder="e.g. Room 204 or Lab 3"
          />
        </label>

        {subjects.length === 0 ? (
          <p className="form-hint field-full">
            You need a subject before adding classes. Add subjects from Settings first.
          </p>
        ) : null}

        {error ? <p className="form-error field-full">{error}</p> : null}
      </form>
    </Modal>
  )
}

export default function Timetable() {
  const { data, saveClass, deleteClass } = useApp()
  const { push } = useToast()
  const week = useMemo(() => getWeekDates(), [])
  const [editing, setEditing] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [mobileDay, setMobileDay] = useState(() => {
    const today = new Date().getDay()
    return WEEK_DAYS.some((day) => day.value === today) ? today : 1
  })

  const nowMinutes = getNowMinutes()
  const totalMinutes = data.timetable.reduce(
    (total, entry) => total + Math.max(0, timeToMinutes(entry.end) - timeToMinutes(entry.start)),
    0,
  )
  const todayIndex = new Date().getDay()
  const todayClasses = data.timetable.filter((entry) => entry.day === todayIndex)
  const gridHeight = (END_HOUR - START_HOUR) * HOUR_HEIGHT
  const hours = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, index) => START_HOUR + index)
  const mobileClasses = data.timetable
    .filter((entry) => entry.day === mobileDay)
    .sort((a, b) => a.start.localeCompare(b.start))

  function subjectFor(entry) {
    return data.subjects.find((subject) => subject.id === entry.subjectId)
  }

  function openNew() {
    setEditing(null)
    setModalOpen(true)
  }

  function openEdit(entry) {
    setEditing(entry)
    setModalOpen(true)
  }

  function handleSave(entry) {
    saveClass(entry)
    push(entry.id ? 'Class updated.' : 'Class added to your timetable.', { title: 'Timetable saved' })
  }

  function handleDelete(entry) {
    setDeleteTarget(entry)
  }

  return (
    <div className="timetable-page">
      <section className="page-toolbar card">
        <div className="toolbar-info">
          <span className="toolbar-icon">
            <CalendarClock size={20} />
          </span>
          <div>
            <h2>Your week at a glance</h2>
            <p>
              {formatDate(week[0].key)} – {formatDate(week[6].key)} · {data.timetable.length} classes ·{' '}
              {Math.round((totalMinutes / 60) * 10) / 10}h contact time
            </p>
          </div>
        </div>
        <div className="toolbar-actions">
          <span className="toolbar-chip">
            <Clock3 size={14} /> {todayClasses.length} today
          </span>
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={16} /> Add class
          </button>
        </div>
      </section>

      <section className="card tt-shell">
        <div className="tt-week-labels">
          <div className="tt-week-copy">
            <h2>Weekly timetable</h2>
            <p>8:00 AM – 9:00 PM · Click any class to edit.</p>
          </div>
          <div className="tt-week-nav" aria-hidden="true">
            <button type="button" className="icon-btn" disabled aria-label="Previous week">
              <ChevronLeft size={16} />
            </button>
            <span>This week</span>
            <button type="button" className="icon-btn" disabled aria-label="Next week">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="tt-desktop-wrap">
          <div className="tt-desktop">
            <div className="tt-head-row">
              <div className="tt-gutter" />
              {week.map((day) => (
                <div className={`tt-day-head ${day.isToday ? 'is-today' : ''}`} key={day.key}>
                  <span>{day.label}</span>
                  <strong>{day.dayNumber}</strong>
                </div>
              ))}
            </div>

            <div className="tt-body" style={{ height: gridHeight }}>
              <div className="tt-time-col">
                {hours.map((hour) => (
                  <span key={hour} style={{ top: (hour - START_HOUR) * HOUR_HEIGHT - 8 }}>
                    {hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
                  </span>
                ))}
              </div>

              {week.map((day) => {
                const classes = data.timetable
                  .filter((entry) => entry.day === day.value)
                  .sort((a, b) => a.start.localeCompare(b.start))
                const showNowLine = day.isToday && nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60
                return (
                  <div className={`tt-day-col ${day.isToday ? 'is-today' : ''}`} key={day.key}>
                    {hours.map((hour) => (
                      <span
                        className="tt-hour-line"
                        key={hour}
                        style={{ top: (hour - START_HOUR) * HOUR_HEIGHT }}
                      />
                    ))}
                    {classes.map((entry) => {
                      const subject = subjectFor(entry)
                      const top = ((timeToMinutes(entry.start) - START_HOUR * 60) / 60) * HOUR_HEIGHT
                      const height = Math.max(
                        44,
                        ((timeToMinutes(entry.end) - timeToMinutes(entry.start)) / 60) * HOUR_HEIGHT,
                      )
                      const color = subject?.color || '#6366f1'
                      return (
                        <button
                          type="button"
                          className="tt-class-block"
                          key={entry.id}
                          onClick={() => openEdit(entry)}
                          style={{
                            top: top + 2,
                            height: height - 4,
                            '--class-color': color,
                            '--class-soft': `${color}18`,
                          }}
                        >
                          <strong>{subject?.name || 'Class'}</strong>
                          <span>{formatTime(entry.start)} – {formatTime(entry.end)}</span>
                          <small>{entry.room}</small>
                        </button>
                      )
                    })}
                    {showNowLine ? (
                      <span className="tt-now-line" style={{ top: ((nowMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT }}>
                        <span className="tt-now-dot" />
                      </span>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="tt-mobile">
          <div className="tt-mobile-tabs">
            {week.map((day) => (
              <button
                type="button"
                key={day.key}
                className={`${mobileDay === day.value ? 'is-active' : ''} ${day.isToday ? 'is-today' : ''}`}
                onClick={() => setMobileDay(day.value)}
              >
                <span>{day.label}</span>
                <strong>{day.dayNumber}</strong>
              </button>
            ))}
          </div>
          <div className="tt-mobile-list">
            {mobileClasses.length === 0 ? (
              <div className="tt-mobile-empty">
                <p>No classes on {WEEK_DAYS.find((day) => day.value === mobileDay)?.long}.</p>
                <button type="button" className="btn btn-secondary btn-sm" onClick={openNew}>
                  <Plus size={15} /> Add a class
                </button>
              </div>
            ) : (
              mobileClasses.map((entry) => {
                const subject = subjectFor(entry)
                return (
                  <button type="button" className="tt-mobile-class" key={entry.id} onClick={() => openEdit(entry)}>
                    <span className="tt-mobile-accent" style={{ background: subject?.color || '#6366f1' }} />
                    <span className="tt-mobile-time">
                      <strong>{formatTime(entry.start)}</strong>
                      <span>{formatTime(entry.end)}</span>
                    </span>
                    <span className="tt-mobile-copy">
                      <strong>{subject?.name || 'Class'}</strong>
                      <span>
                        <MapPin size={12} /> {entry.room || 'Room TBA'}
                        <UserRound size={12} /> {subject?.faculty || 'Faculty TBA'}
                      </span>
                    </span>
                    <span className={`class-type type-${(entry.type || 'lecture').toLowerCase()}`}>{entry.type}</span>
                  </button>
                )
              })
            )}
          </div>
        </div>
      </section>

      {modalOpen ? (
        <ClassModal
          entry={editing}
          subjects={data.subjects}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete this class?"
          message={`${subjectFor(deleteTarget)?.name || 'This class'} will be removed from your weekly timetable.`}
          confirmLabel="Delete class"
          onConfirm={() => {
            deleteClass(deleteTarget.id)
            setModalOpen(false)
            push('Class removed from your timetable.', { variant: 'info' })
          }}
          onClose={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  )
}
