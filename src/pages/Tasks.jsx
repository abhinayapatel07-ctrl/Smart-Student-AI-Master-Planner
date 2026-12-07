import { useMemo, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Filter,
  ListTodo,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import ProgressRing from '../components/ui/ProgressRing'
import { getTaskStats } from '../utils/analytics'
import { daysUntil, formatDate, formatMinutes, relativeDue, todayKey } from '../utils/date'

const PRIORITIES = ['high', 'medium', 'low']
const CATEGORY_LABELS = { assignment: 'Assignment', task: 'Task' }

const blankTask = (subjects, category = 'task') => ({
  title: '',
  subjectId: subjects[0]?.id || '',
  category,
  priority: 'medium',
  due: todayKey(),
  estimate: 45,
  notes: '',
})

function TaskModal({ task, subjects, defaultCategory, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(() => (task ? { ...task } : blankTask(subjects, defaultCategory)))
  const [error, setError] = useState('')
  const isEditing = Boolean(task?.id)

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function submit(event) {
    event.preventDefault()
    if (!form.title.trim()) {
      setError('Give your task a clear title.')
      return
    }
    onSave({
      ...form,
      title: form.title.trim(),
      id: task?.id,
      completed: task?.completed || false,
      createdAt: task?.createdAt || new Date().toISOString(),
    })
    onClose()
  }

  return (
    <Modal
      title={isEditing ? 'Edit task' : 'Add a task'}
      subtitle={isEditing ? 'Keep the details fresh and realistic.' : 'Small, specific tasks are easier to finish.'}
      onClose={onClose}
      footer={
        <div className="modal-footer-split">
          {isEditing ? (
            <button type="button" className="btn btn-ghost btn-danger-text" onClick={() => onDelete(task)}>
              <Trash2 size={15} /> Delete
            </button>
          ) : (
            <span />
          )}
          <div className="modal-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" form="task-form" className="btn btn-primary">
              {isEditing ? 'Save changes' : 'Add task'}
            </button>
          </div>
        </div>
      }
    >
      <form id="task-form" className="form-grid" onSubmit={submit}>
        <label className="field field-full">
          <span>Task title</span>
          <input
            type="text"
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            placeholder="e.g. Finish DSA problem set 4"
            autoFocus
            required
          />
        </label>

        <label className="field">
          <span>Subject</span>
          <select value={form.subjectId} onChange={(event) => update('subjectId', event.target.value)}>
            <option value="">General</option>
            {subjects.map((subject) => (
              <option value={subject.id} key={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Type</span>
          <select value={form.category} onChange={(event) => update('category', event.target.value)}>
            <option value="task">Task</option>
            <option value="assignment">Assignment</option>
          </select>
        </label>

        <label className="field">
          <span>Priority</span>
          <select value={form.priority} onChange={(event) => update('priority', event.target.value)}>
            {PRIORITIES.map((priority) => (
              <option value={priority} key={priority}>
                {priority[0].toUpperCase() + priority.slice(1)}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Due date</span>
          <input type="date" value={form.due} onChange={(event) => update('due', event.target.value)} required />
        </label>

        <label className="field">
          <span>Estimated time (minutes)</span>
          <input
            type="number"
            min="5"
            step="5"
            value={form.estimate}
            onChange={(event) => update('estimate', Number(event.target.value))}
          />
        </label>

        <label className="field field-full">
          <span>Notes (optional)</span>
          <textarea
            rows="3"
            value={form.notes || ''}
            onChange={(event) => update('notes', event.target.value)}
            placeholder="Any details, links or questions to remember…"
          />
        </label>

        {error ? <p className="form-error field-full">{error}</p> : null}
      </form>
    </Modal>
  )
}

export default function Tasks() {
  const { data, saveTask, deleteTask, toggleTask } = useApp()
  const { push } = useToast()
  const [tab, setTab] = useState('open')
  const [priority, setPriority] = useState('all')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('due')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const stats = getTaskStats(data.tasks)
  const today = todayKey()

  const counts = {
    open: data.tasks.filter((task) => !task.completed).length,
    assignment: data.tasks.filter((task) => !task.completed && task.category === 'assignment').length,
    task: data.tasks.filter((task) => !task.completed && task.category === 'task').length,
    completed: stats.completed,
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    let list = data.tasks.filter((task) => {
      if (tab === 'completed' && !task.completed) return false
      if (tab !== 'completed' && task.completed) return false
      if (tab === 'assignment' && task.category !== 'assignment') return false
      if (tab === 'task' && task.category !== 'task') return false
      if (priority !== 'all' && task.priority !== priority) return false
      if (subjectFilter !== 'all' && task.subjectId !== subjectFilter) return false
      if (query) {
        const subjectName = data.subjects.find((subject) => subject.id === task.subjectId)?.name || ''
        if (!`${task.title} ${subjectName} ${task.notes}`.toLowerCase().includes(query)) return false
      }
      return true
    })

    list = [...list].sort((a, b) => {
      if (sort === 'priority') {
        const rank = { high: 0, medium: 1, low: 2 }
        return rank[a.priority] - rank[b.priority] || a.due.localeCompare(b.due)
      }
      if (sort === 'created') return (b.createdAt || '').localeCompare(a.createdAt || '')
      return `${a.due}${a.title}`.localeCompare(`${b.due}${b.title}`)
    })
    return list
  }, [data.tasks, data.subjects, tab, priority, subjectFilter, search, sort])

  const groups = useMemo(() => {
    if (tab === 'completed') return [{ key: 'done', label: 'Completed tasks', tasks: filtered }]
    const sections = [
      { key: 'overdue', label: 'Overdue', tasks: [] },
      { key: 'today', label: 'Due today', tasks: [] },
      { key: 'week', label: 'Next 7 days', tasks: [] },
      { key: 'later', label: 'Later', tasks: [] },
    ]
    filtered.forEach((task) => {
      const diff = daysUntil(task.due)
      if (diff === null) sections[3].tasks.push(task)
      else if (diff < 0) sections[0].tasks.push(task)
      else if (diff === 0) sections[1].tasks.push(task)
      else if (diff <= 7) sections[2].tasks.push(task)
      else sections[3].tasks.push(task)
    })
    return sections.filter((section) => section.tasks.length > 0)
  }, [filtered, tab])

  function openNew() {
    setEditing(null)
    setModalOpen(true)
  }

  function openEdit(task) {
    setEditing(task)
    setModalOpen(true)
  }

  function handleSave(task) {
    saveTask(task)
    push(task.id ? 'Task updated.' : 'Task added. You’ve got this!', { title: 'Task saved' })
  }

  function handleToggle(task) {
    toggleTask(task.id)
    if (!task.completed) push(`“${task.title}” is complete.`, { title: 'Nice work' })
  }

  const activeFilters = (priority !== 'all' ? 1 : 0) + (subjectFilter !== 'all' ? 1 : 0)

  return (
    <div className="tasks-page">
      <div className="task-stats-grid">
        <article className="task-stat card">
          <span className="task-stat-icon tone-indigo">
            <ListTodo size={19} />
          </span>
          <div>
            <span>Open tasks</span>
            <strong>{stats.pending}</strong>
            <small>{stats.thisWeek} due this week</small>
          </div>
        </article>
        <article className="task-stat card">
          <span className="task-stat-icon tone-amber">
            <CalendarDays size={19} />
          </span>
          <div>
            <span>Due today</span>
            <strong>{stats.today}</strong>
            <small>{stats.today ? 'Finish strong today' : 'Nothing due today'}</small>
          </div>
        </article>
        <article className={`task-stat card ${stats.overdue > 0 ? 'has-warning' : ''}`}>
          <span className="task-stat-icon tone-rose">
            <TriangleAlert size={19} />
          </span>
          <div>
            <span>Overdue</span>
            <strong>{stats.overdue}</strong>
            <small>{stats.overdue ? 'Clear these first' : 'All clear'}</small>
          </div>
        </article>
        <article className="task-stat card task-stat-progress">
          <ProgressRing progress={stats.completionRate / 100} size={64} stroke={6} color="var(--success)" label="Completion rate">
            <strong>{stats.completionRate}%</strong>
          </ProgressRing>
          <div>
            <span>Completion</span>
            <strong>
              {stats.completed}/{stats.total}
            </strong>
            <small>tasks finished</small>
          </div>
        </article>
      </div>

      <section className="card task-manager">
        <div className="task-toolbar">
          <div className="task-tabs" role="tablist" aria-label="Task filters">
            {[
              ['open', 'All open', counts.open],
              ['assignment', 'Assignments', counts.assignment],
              ['task', 'Tasks', counts.task],
              ['completed', 'Completed', counts.completed],
            ].map(([value, label, count]) => (
              <button
                type="button"
                role="tab"
                aria-selected={tab === value}
                key={value}
                className={tab === value ? 'is-active' : ''}
                onClick={() => setTab(value)}
              >
                {label} <span>{count}</span>
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <Plus size={16} /> Add task
          </button>
        </div>

        <div className="task-filters">
          <label className="search-field">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search tasks, subjects or notes…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search tasks"
            />
          </label>

          <div className="filter-group">
            <span className="filter-label">
              <Filter size={14} /> Priority
            </span>
            <select value={priority} onChange={(event) => setPriority(event.target.value)} aria-label="Filter by priority">
              <option value="all">All priorities</option>
              {PRIORITIES.map((value) => (
                <option value={value} key={value}>
                  {value[0].toUpperCase() + value.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <span className="filter-label">Subject</span>
            <select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} aria-label="Filter by subject">
              <option value="all">All subjects</option>
              {data.subjects.map((subject) => (
                <option value={subject.id} key={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <span className="filter-label">
              <SlidersHorizontal size={14} /> Sort
            </span>
            <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort tasks">
              <option value="due">Due date</option>
              <option value="priority">Priority</option>
              <option value="created">Newest</option>
            </select>
          </div>

          {activeFilters > 0 ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm clear-filters"
              onClick={() => {
                setPriority('all')
                setSubjectFilter('all')
              }}
            >
              Clear {activeFilters} filter{activeFilters === 1 ? '' : 's'}
            </button>
          ) : null}
        </div>

        <div className="task-list-wrap">
          {groups.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title={tab === 'completed' ? 'Nothing completed yet' : 'No tasks match this view'}
              message={
                tab === 'completed'
                  ? 'Complete a task and it will appear here as proof of your progress.'
                  : 'Try a different filter, or add something new to work on.'
              }
              action={
                <button type="button" className="btn btn-secondary btn-sm" onClick={openNew}>
                  <Plus size={15} /> Add task
                </button>
              }
            />
          ) : (
            groups.map((group) => (
              <div className="task-group" key={group.key}>
                <div className="task-group-head">
                  <h3>{group.label}</h3>
                  <span>{group.tasks.length}</span>
                </div>
                {group.tasks.map((task) => {
                  const subject = data.subjects.find((item) => item.id === task.subjectId)
                  const overdue = !task.completed && daysUntil(task.due) < 0
                  const CategoryIcon = task.category === 'assignment' ? NotebookPen : ListTodo
                  return (
                    <div className={`task-row ${task.completed ? 'is-complete' : ''}`} key={task.id}>
                      <button
                        type="button"
                        className={`task-check ${task.completed ? 'is-checked' : ''}`}
                        onClick={() => handleToggle(task)}
                        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                      >
                        {task.completed ? <CheckCircle2 size={16} /> : null}
                      </button>
                      <div
                        className="task-row-main"
                        role="button"
                        tabIndex={0}
                        onClick={() => openEdit(task)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') openEdit(task)
                        }}
                      >
                        <div className="task-row-title">
                          <strong>{task.title}</strong>
                          <span className={`priority-pill priority-${task.priority}`}>{task.priority}</span>
                        </div>
                        <div className="task-row-meta">
                          <span className="meta-item">
                            <span className="legend-dot" style={{ background: subject?.color || '#94a3b8' }} />
                            {subject?.name || 'General'}
                          </span>
                          <span className="meta-item">
                            <CategoryIcon size={13} /> {CATEGORY_LABELS[task.category] || 'Task'}
                          </span>
                          <span className={`meta-item ${overdue ? 'is-overdue' : ''}`}>
                            <CalendarDays size={13} /> {relativeDue(task.due)}
                          </span>
                          <span className="meta-item">
                            <Clock3 size={13} /> {formatMinutes(task.estimate || 0)}
                          </span>
                        </div>
                        {task.notes ? <p className="task-row-note">{task.notes}</p> : null}
                      </div>
                      <div className="task-row-actions">
                        <button type="button" className="icon-btn" onClick={() => openEdit(task)} aria-label="Edit task">
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-danger"
                          onClick={() => setDeleteTarget(task)}
                          aria-label="Delete task"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            ))
          )}
        </div>

        {filtered.length > 0 ? (
          <div className="task-list-footer">
            <span>
              Showing <strong>{filtered.length}</strong> {tab === 'completed' ? 'completed' : 'open'} task{filtered.length === 1 ? '' : 's'}
            </span>
            <span>Total estimate: {formatMinutes(filtered.reduce((total, task) => total + (task.estimate || 0), 0))}</span>
          </div>
        ) : null}
      </section>

      {modalOpen ? (
        <TaskModal
          task={editing}
          subjects={data.subjects}
          defaultCategory={tab === 'assignment' ? 'assignment' : 'task'}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
          onDelete={setDeleteTarget}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete this task?"
          message={`“${deleteTarget.title}” will be removed permanently.`}
          confirmLabel="Delete task"
          onConfirm={() => {
            deleteTask(deleteTarget.id)
            setModalOpen(false)
            push('Task deleted.', { variant: 'info' })
          }}
          onClose={() => setDeleteTarget(null)}
        />
      ) : null}

      <p className="sr-only" aria-live="polite">
        {filtered.length} tasks shown. Today is {formatDate(today, { weekday: 'long' })}.
      </p>
    </div>
  )
}
