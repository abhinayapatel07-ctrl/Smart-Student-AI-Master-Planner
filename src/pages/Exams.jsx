import { useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  MapPin,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useFocusTimer } from '../context/FocusContext'
import { useToast } from '../context/ToastContext'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import ProgressRing from '../components/ui/ProgressRing'
import Countdown from '../components/ui/Countdown'
import { getUpcomingExams } from '../utils/analytics'
import { daysUntil, formatDate, formatLongDate, formatTime, todayKey } from '../utils/date'

const EXAM_TYPES = ['Mid-semester', 'Unit test', 'Final exam', 'Quiz', 'Practical']

function blankExam(subjects) {
  return {
    subjectId: subjects[0]?.id || '',
    title: '',
    date: todayKey(),
    time: '10:00',
    room: '',
    type: 'Mid-semester',
    prep: 20,
    syllabus: '',
  }
}

function ExamModal({ exam, subjects, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(() => (exam ? { ...exam } : blankExam(subjects)))
  const [error, setError] = useState('')
  const isEditing = Boolean(exam?.id)

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function submit(event) {
    event.preventDefault()
    if (!form.subjectId) {
      setError('Choose the subject this exam belongs to.')
      return
    }
    if (!form.date) {
      setError('Add the exam date.')
      return
    }
    const subject = subjects.find((item) => item.id === form.subjectId)
    onSave({
      ...form,
      title: form.title.trim() || `${subject?.name || 'Subject'} — ${form.type}`,
      prep: Number(form.prep) || 0,
      id: exam?.id,
    })
    onClose()
  }

  return (
    <Modal
      title={isEditing ? 'Edit exam' : 'Add an exam'}
      subtitle="Countdowns, readiness and AI plans update as soon as you save."
      onClose={onClose}
      footer={
        <div className="modal-footer-split">
          {isEditing ? (
            <button type="button" className="btn btn-ghost btn-danger-text" onClick={() => onDelete(exam)}>
              <Trash2 size={15} /> Delete
            </button>
          ) : (
            <span />
          )}
          <div className="modal-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" form="exam-form" className="btn btn-primary">
              {isEditing ? 'Save changes' : 'Add exam'}
            </button>
          </div>
        </div>
      }
    >
      <form id="exam-form" className="form-grid" onSubmit={submit}>
        <label className="field field-full">
          <span>Exam title (optional)</span>
          <input
            type="text"
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            placeholder="e.g. Data Structures — Mid Semester"
            autoFocus
          />
        </label>

        <label className="field">
          <span>Subject</span>
          <select value={form.subjectId} onChange={(event) => update('subjectId', event.target.value)} required>
            <option value="" disabled>Select a subject</option>
            {subjects.map((subject) => (
              <option value={subject.id} key={subject.id}>{subject.name}</option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Exam type</span>
          <select value={form.type} onChange={(event) => update('type', event.target.value)}>
            {EXAM_TYPES.map((type) => <option key={type}>{type}</option>)}
          </select>
        </label>

        <label className="field">
          <span>Date</span>
          <input type="date" value={form.date} onChange={(event) => update('date', event.target.value)} required />
        </label>

        <label className="field">
          <span>Start time</span>
          <input type="time" value={form.time} onChange={(event) => update('time', event.target.value)} required />
        </label>

        <label className="field">
          <span>Room / hall</span>
          <input
            type="text"
            value={form.room}
            onChange={(event) => update('room', event.target.value)}
            placeholder="e.g. Hall B"
          />
        </label>

        <label className="field">
          <span>Current readiness: {form.prep}%</span>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={form.prep}
            onChange={(event) => update('prep', Number(event.target.value))}
            className="range-input"
          />
        </label>

        <label className="field field-full">
          <span>Syllabus / topics</span>
          <textarea
            rows="3"
            value={form.syllabus}
            onChange={(event) => update('syllabus', event.target.value)}
            placeholder="Comma-separated topics help the AI planner choose focused sessions."
          />
        </label>

        {error ? <p className="form-error field-full">{error}</p> : null}
      </form>
    </Modal>
  )
}

export default function Exams({ onNavigate }) {
  const { data, saveExam, deleteExam } = useApp()
  const { startSession } = useFocusTimer()
  const { push } = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const upcoming = getUpcomingExams(data.exams)
  const past = data.exams
    .filter((exam) => (daysUntil(exam.date) ?? 0) < 0)
    .sort((a, b) => b.date.localeCompare(a.date))
  const nextExam = upcoming[0]
  const averagePrep = upcoming.length
    ? Math.round(upcoming.reduce((total, exam) => total + (Number(exam.prep) || 0), 0) / upcoming.length)
    : 0
  const nearestDays = nextExam ? daysUntil(nextExam.date) : null

  function openNew() {
    setEditing(null)
    setModalOpen(true)
  }

  function openEdit(exam) {
    setEditing(exam)
    setModalOpen(true)
  }

  function handleSave(exam) {
    saveExam(exam)
    push(exam.id ? 'Exam updated.' : 'Exam added — countdown started.', { title: 'Exam saved' })
  }

  function handlePrep(exam, value) {
    saveExam({ ...exam, prep: Number(value) })
  }

  function handleRevise(exam) {
    startSession({ subjectId: exam.subjectId, minutes: 25 })
    push(`Revision session started for ${data.subjects.find((subject) => subject.id === exam.subjectId)?.name || 'this exam'}.`, {
      title: 'Revision mode',
    })
    onNavigate('focus')
  }

  return (
    <div className="exams-page">
      <section className="page-toolbar card">
        <div className="toolbar-info">
          <span className="toolbar-icon tone-violet">
            <GraduationCap size={20} />
          </span>
          <div>
            <h2>Exam command centre</h2>
            <p>{upcoming.length} upcoming exams · {averagePrep}% average readiness · {past.length} completed</p>
          </div>
        </div>
        <div className="toolbar-actions">
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={16} /> Add exam
          </button>
        </div>
      </section>

      {nextExam ? (
        <section className="exam-hero">
          <div className="exam-hero-glow" />
          <div className="exam-hero-main">
            <span className="exam-hero-label">
              <Target size={14} /> Nearest exam
            </span>
            <h2>{nextExam.title}</h2>
            <p className="exam-hero-meta">
              <span><CalendarDays size={14} /> {formatLongDate(nextExam.date)}</span>
              <span><Clock3 size={14} /> {formatTime(nextExam.time)}</span>
              <span><MapPin size={14} /> {nextExam.room || 'Venue TBA'}</span>
            </p>
            <div className="exam-hero-countdown">
              <span className="exam-hero-countdown-label">Time remaining</span>
              <Countdown date={nextExam.date} time={nextExam.time} />
            </div>
            <div className="exam-hero-actions">
              <button type="button" className="btn btn-hero-primary" onClick={() => handleRevise(nextExam)}>
                <Play size={15} fill="currentColor" /> Revise for 25 min
              </button>
              <button type="button" className="btn btn-hero-ghost" onClick={() => onNavigate('planner')}>
                <Sparkles size={15} /> AI revision plan
              </button>
            </div>
          </div>
          <div className="exam-hero-side">
            <ProgressRing
              progress={(Number(nextExam.prep) || 0) / 100}
              size={156}
              stroke={11}
              color="#ffffff"
              trackColor="rgba(255,255,255,0.16)"
            >
              <strong>{nextExam.prep || 0}%</strong>
              <span>ready</span>
            </ProgressRing>
            <div className="exam-hero-side-copy">
              <strong>{nearestDays === 0 ? 'Exam day' : `${nearestDays} day${nearestDays === 1 ? '' : 's'} left`}</strong>
              <span>
                {nextExam.syllabus
                  ? nextExam.syllabus.split(',')[0]
                  : 'Update your readiness as you revise.'}
              </span>
            </div>
          </div>
        </section>
      ) : null}

      <div className="exam-list-head">
        <div>
          <h2>Upcoming exams</h2>
          <p>Track dates, rooms and revision readiness in one place.</p>
        </div>
        <span className="count-pill">{upcoming.length}</span>
      </div>

      {upcoming.length === 0 ? (
        <section className="card">
          <EmptyState
            icon={GraduationCap}
            title="No upcoming exams"
            message="Add your exam schedule to get live countdowns, readiness tracking and smarter AI plans."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>
                <Plus size={15} /> Add your first exam
              </button>
            }
          />
        </section>
      ) : (
        <div className="exam-grid">
          {upcoming.map((exam) => {
            const subject = data.subjects.find((item) => item.id === exam.subjectId)
            const days = daysUntil(exam.date)
            const prep = Number(exam.prep) || 0
            return (
              <article className="exam-card card" key={exam.id} style={{ '--exam-color': subject?.color || '#6366f1' }}>
                <div className="exam-card-accent" />
                <div className="exam-card-top">
                  <span className="exam-subject-pill">
                    <span style={{ background: subject?.color }} />
                    {subject?.name || 'Exam'}
                  </span>
                  <span className={`exam-days-pill ${days <= 3 ? 'is-urgent' : ''}`}>
                    {days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days} days`}
                  </span>
                </div>
                <h3>{exam.title}</h3>
                <div className="exam-card-meta">
                  <span><CalendarDays size={13} /> {formatDate(exam.date, { weekday: 'short' })}</span>
                  <span><Clock3 size={13} /> {formatTime(exam.time)}</span>
                  <span><MapPin size={13} /> {exam.room || 'TBA'}</span>
                </div>
                <div className="exam-card-syllabus">
                  {exam.syllabus || 'No syllabus topics added yet.'}
                </div>
                <div className="exam-card-readiness">
                  <div className="exam-readiness-head">
                    <span>Readiness</span>
                    <strong>{prep}%</strong>
                  </div>
                  <div className="readiness-track">
                    <span style={{ width: `${prep}%`, background: subject?.color || 'var(--primary)' }} />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={prep}
                    onChange={(event) => handlePrep(exam, event.target.value)}
                    aria-label={`Update readiness for ${exam.title}`}
                    className="readiness-range"
                  />
                </div>
                <div className="exam-card-footer">
                  <span className="exam-type-pill">{exam.type}</span>
                  <div className="exam-card-actions">
                    <button type="button" className="icon-btn" onClick={() => openEdit(exam)} aria-label="Edit exam">
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      onClick={() => setDeleteTarget(exam)}
                      aria-label="Delete exam"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <div className="exam-summary-grid">
        <article className="card exam-summary-card">
          <span className="exam-summary-icon tone-violet"><Target size={19} /></span>
          <div>
            <span>Average readiness</span>
            <strong>{averagePrep}%</strong>
            <small>across {upcoming.length} upcoming exam{upcoming.length === 1 ? '' : 's'}</small>
          </div>
        </article>
        <article className="card exam-summary-card">
          <span className="exam-summary-icon tone-amber"><TrendingUp size={19} /></span>
          <div>
            <span>Nearest exam</span>
            <strong>{nearestDays === null ? '—' : nearestDays === 0 ? 'Today' : `${nearestDays} days`}</strong>
            <small>{nextExam ? nextExam.title : 'Add an exam to track it'}</small>
          </div>
        </article>
        <article className="card exam-summary-card">
          <span className="exam-summary-icon tone-emerald"><CheckCircle2 size={19} /></span>
          <div>
            <span>Completed exams</span>
            <strong>{past.length}</strong>
            <small>Keep your notes for finals</small>
          </div>
        </article>
      </div>

      {past.length ? (
        <section className="card past-exams">
          <div className="card-head">
            <div>
              <span className="card-eyebrow">ARCHIVE</span>
              <h2>Past exams</h2>
            </div>
            <span className="count-pill">{past.length}</span>
          </div>
          <ul className="past-exam-list">
            {past.map((exam) => (
              <li key={exam.id}>
                <span className="past-check"><CheckCircle2 size={15} /></span>
                <div>
                  <strong>{exam.title}</strong>
                  <span>{formatDate(exam.date)} · {exam.room || 'Room TBA'}</span>
                </div>
                <button type="button" className="icon-btn" onClick={() => setDeleteTarget(exam)} aria-label="Delete past exam">
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {modalOpen ? (
        <ExamModal
          exam={editing}
          subjects={data.subjects}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
          onDelete={setDeleteTarget}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete this exam?"
          message={`“${deleteTarget.title}” and its countdown will be removed from your planner.`}
          confirmLabel="Delete exam"
          onConfirm={() => {
            deleteExam(deleteTarget.id)
            setModalOpen(false)
            push('Exam removed.', { variant: 'info' })
          }}
          onClose={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  )
}
