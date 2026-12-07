import { useState } from 'react'
import {
  Bell,
  BookOpen,
  Check,
  Cloud,
  CloudOff,
  Database,
  HardDrive,
  LogOut,
  Mail,
  Moon,
  Palette,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserRound,
  Volume2,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { SUBJECT_COLORS } from '../data/sampleData'
import { formatMinutes } from '../utils/date'

function initials(name = 'Student') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function SectionHead({ eyebrow, title, subtitle, icon: Icon }) {
  return (
    <div className="settings-section-head">
      <span className="settings-section-icon"><Icon size={18} /></span>
      <div>
        <span className="card-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
    </div>
  )
}

export default function Settings() {
  const {
    data,
    activeUser,
    isDemo,
    isFirebaseConfigured,
    syncStatus,
    syncError,
    saveProfile,
    savePreferences,
    saveSubject,
    deleteSubject,
    loadSampleData,
    clearAllData,
    signOutUser,
    sendResetEmail,
  } = useApp()
  const { push } = useToast()

  const [profile, setProfile] = useState({
    name: data.profile.name || '',
    email: data.profile.email || '',
    college: data.profile.college || '',
    course: data.profile.course || '',
    year: data.profile.year || '',
    avatarColor: data.profile.avatarColor || '#5b5bd6',
  })
  const [preferences, setPreferences] = useState({ ...data.preferences })
  const [subjectDraft, setSubjectDraft] = useState({
    name: '',
    code: '',
    faculty: '',
    color: SUBJECT_COLORS[data.subjects.length % SUBJECT_COLORS.length],
  })
  const [confirm, setConfirm] = useState(null)
  const [permission, setPermission] = useState(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  )

  function saveProfileForm(event) {
    event.preventDefault()
    if (!profile.name.trim()) {
      push('Add your name before saving your profile.', { variant: 'error' })
      return
    }
    saveProfile({ ...profile, name: profile.name.trim() })
    push('Profile saved.', { title: 'Looking good' })
  }

  function savePreferencesForm(event) {
    event.preventDefault()
    savePreferences({
      ...preferences,
      weekdayHours: Number(preferences.weekdayHours) || 4,
      weekendHours: Number(preferences.weekendHours) || 6,
      dailyGoalMinutes: Number(preferences.dailyGoalMinutes) || 120,
      focusLength: Number(preferences.focusLength) || 25,
      shortBreak: Number(preferences.shortBreak) || 5,
      longBreak: Number(preferences.longBreak) || 15,
      longBreakAfter: Number(preferences.longBreakAfter) || 4,
    })
    push('Study preferences saved. New AI plans will use these settings.', { title: 'Preferences updated' })
  }

  function addSubject(event) {
    event.preventDefault()
    if (!subjectDraft.name.trim()) {
      push('Give your subject a name first.', { variant: 'error' })
      return
    }
    saveSubject({
      name: subjectDraft.name.trim(),
      code: subjectDraft.code.trim(),
      faculty: subjectDraft.faculty.trim(),
      color: subjectDraft.color,
    })
    setSubjectDraft({
      name: '',
      code: '',
      faculty: '',
      color: SUBJECT_COLORS[(data.subjects.length + 1) % SUBJECT_COLORS.length],
    })
    push('Subject added. You can now use it in classes, tasks and exams.', { title: 'Subject created' })
  }

  async function enableNotifications() {
    if (typeof Notification === 'undefined') {
      push('This browser does not support notifications.', { variant: 'error' })
      return
    }
    const result = await Notification.requestPermission()
    setPermission(result)
    if (result === 'granted') {
      push('Browser notifications enabled.', { title: 'Notifications on' })
    } else {
      push('Permission not granted. In-app reminders still work.', { variant: 'info' })
    }
  }

  async function resetPassword() {
    const email = data.profile.email || activeUser?.email
    if (!email) {
      push('No email address is available for this account.', { variant: 'error' })
      return
    }
    try {
      await sendResetEmail(email)
      push(`Password reset email sent to ${email}.`, { variant: 'info' })
    } catch (error) {
      push(error.message, { variant: 'error' })
    }
  }

  function handleConfirm() {
    if (confirm === 'sample') {
      loadSampleData()
      push('Sample workspace restored with fresh dates.', { title: 'Demo restored' })
    }
    if (confirm === 'clear') {
      clearAllData()
      push('All planner data cleared. Start fresh when you’re ready.', { variant: 'info' })
    }
    if (confirm?.type === 'subject') {
      deleteSubject(confirm.subject.id)
      push(`${confirm.subject.name} and its linked records were removed.`, { variant: 'info' })
    }
    if (confirm === 'signout') {
      signOutUser()
    }
    setConfirm(null)
  }

  const permissionLabel = permission === 'granted' ? 'Enabled' : permission === 'denied' ? 'Blocked' : permission === 'unsupported' ? 'Not supported' : 'Off'
  const syncLabel = isDemo ? 'Local demo mode' : syncStatus === 'saved' ? 'Synced to Firebase' : syncStatus === 'saving' ? 'Saving changes…' : syncStatus === 'error' ? 'Sync problem' : 'Connecting…'

  return (
    <div className="settings-page">
      <div className="settings-layout">
        <div className="settings-main">
          <section className="card settings-card">
            <SectionHead
              eyebrow="PROFILE"
              title="Your student profile"
              subtitle="Used across your dashboard, plans and progress reports."
              icon={UserRound}
            />
            <form className="settings-form" onSubmit={saveProfileForm}>
              <div className="avatar-editor">
                <span className="avatar avatar-lg" style={{ background: profile.avatarColor }}>
                  {initials(profile.name || 'Student')}
                </span>
                <div>
                  <strong>Avatar colour</strong>
                  <div className="color-picker">
                    {SUBJECT_COLORS.map((color) => (
                      <button
                        type="button"
                        key={color}
                        className={profile.avatarColor === color ? 'is-active' : ''}
                        style={{ background: color }}
                        onClick={() => setProfile((current) => ({ ...current, avatarColor: color }))}
                        aria-label={`Choose avatar colour ${color}`}
                      >
                        {profile.avatarColor === color ? <Check size={12} /> : null}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span>Full name</span>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                    placeholder="Your name"
                  />
                </label>
                <label className="field">
                  <span>Email</span>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))}
                    placeholder="you@college.edu"
                  />
                </label>
                <label className="field">
                  <span>College / university</span>
                  <input
                    type="text"
                    value={profile.college}
                    onChange={(event) => setProfile((current) => ({ ...current, college: event.target.value }))}
                    placeholder="Your institution"
                  />
                </label>
                <label className="field">
                  <span>Course</span>
                  <input
                    type="text"
                    value={profile.course}
                    onChange={(event) => setProfile((current) => ({ ...current, course: event.target.value }))}
                    placeholder="e.g. B.Tech Computer Science"
                  />
                </label>
                <label className="field">
                  <span>Year / semester</span>
                  <input
                    type="text"
                    value={profile.year}
                    onChange={(event) => setProfile((current) => ({ ...current, year: event.target.value }))}
                    placeholder="e.g. 3rd Year · Semester 5"
                  />
                </label>
              </div>
              <div className="settings-form-actions">
                <button type="submit" className="btn btn-primary">Save profile</button>
              </div>
            </form>
          </section>

          <section className="card settings-card">
            <SectionHead
              eyebrow="STUDY RHYTHM"
              title="Planning preferences"
              subtitle="SmartStudy AI uses these numbers to build realistic study blocks."
              icon={Settings2}
            />
            <form className="settings-form" onSubmit={savePreferencesForm}>
              <div className="form-grid">
                <label className="field">
                  <span>Weekday availability</span>
                  <select
                    value={preferences.weekdayHours}
                    onChange={(event) => setPreferences((current) => ({ ...current, weekdayHours: Number(event.target.value) }))}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((hours) => (
                      <option value={hours} key={hours}>{hours} hour{hours === 1 ? '' : 's'} / day</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Weekend availability</span>
                  <select
                    value={preferences.weekendHours}
                    onChange={(event) => setPreferences((current) => ({ ...current, weekendHours: Number(event.target.value) }))}
                  >
                    {[2, 3, 4, 5, 6, 7, 8, 10].map((hours) => (
                      <option value={hours} key={hours}>{hours} hours / day</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Daily focus goal</span>
                  <select
                    value={preferences.dailyGoalMinutes}
                    onChange={(event) => setPreferences((current) => ({ ...current, dailyGoalMinutes: Number(event.target.value) }))}
                  >
                    {[60, 90, 120, 150, 180, 240].map((minutes) => (
                      <option value={minutes} key={minutes}>{formatMinutes(minutes)} per day</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Focus length</span>
                  <select
                    value={preferences.focusLength}
                    onChange={(event) => setPreferences((current) => ({ ...current, focusLength: Number(event.target.value) }))}
                  >
                    {[15, 20, 25, 30, 45, 50].map((minutes) => (
                      <option value={minutes} key={minutes}>{minutes} minutes</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Short break</span>
                  <select
                    value={preferences.shortBreak}
                    onChange={(event) => setPreferences((current) => ({ ...current, shortBreak: Number(event.target.value) }))}
                  >
                    {[3, 5, 8, 10].map((minutes) => (
                      <option value={minutes} key={minutes}>{minutes} minutes</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Long break</span>
                  <select
                    value={preferences.longBreak}
                    onChange={(event) => setPreferences((current) => ({ ...current, longBreak: Number(event.target.value) }))}
                  >
                    {[10, 15, 20, 25, 30].map((minutes) => (
                      <option value={minutes} key={minutes}>{minutes} minutes</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Rounds before long break</span>
                  <select
                    value={preferences.longBreakAfter}
                    onChange={(event) => setPreferences((current) => ({ ...current, longBreakAfter: Number(event.target.value) }))}
                  >
                    {[3, 4, 5].map((rounds) => (
                      <option value={rounds} key={rounds}>{rounds} rounds</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="settings-form-actions">
                <button type="submit" className="btn btn-primary">Save preferences</button>
              </div>
            </form>
          </section>

          <section className="card settings-card">
            <SectionHead
              eyebrow="SUBJECTS"
              title="Subjects"
              subtitle="Subjects connect your timetable, tasks, exams and AI study plan."
              icon={BookOpen}
            />
            <div className="subject-list">
              {data.subjects.length === 0 ? (
                <p className="muted-text">No subjects yet. Add your first subject below.</p>
              ) : (
                data.subjects.map((subject) => {
                  const taskCount = data.tasks.filter((task) => task.subjectId === subject.id).length
                  return (
                    <div className="subject-row" key={subject.id}>
                      <span className="subject-color" style={{ background: subject.color }} />
                      <div className="subject-copy">
                        <strong>{subject.name}</strong>
                        <span>
                          {subject.code || 'No code'} {subject.faculty ? `· ${subject.faculty}` : ''} · {taskCount} task{taskCount === 1 ? '' : 's'}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        onClick={() => setConfirm({ type: 'subject', subject })}
                        aria-label={`Delete ${subject.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )
                })
              )}
            </div>
            <form className="subject-add-form" onSubmit={addSubject}>
              <label className="field">
                <span>Subject name</span>
                <input
                  type="text"
                  value={subjectDraft.name}
                  onChange={(event) => setSubjectDraft((current) => ({ ...current, name: event.target.value }))}
                  placeholder="e.g. Machine Learning"
                />
              </label>
              <label className="field">
                <span>Code</span>
                <input
                  type="text"
                  value={subjectDraft.code}
                  onChange={(event) => setSubjectDraft((current) => ({ ...current, code: event.target.value }))}
                  placeholder="CS401"
                />
              </label>
              <label className="field">
                <span>Faculty</span>
                <input
                  type="text"
                  value={subjectDraft.faculty}
                  onChange={(event) => setSubjectDraft((current) => ({ ...current, faculty: event.target.value }))}
                  placeholder="Optional"
                />
              </label>
              <div className="field">
                <span>Colour</span>
                <div className="color-picker">
                  {SUBJECT_COLORS.map((color) => (
                    <button
                      type="button"
                      key={color}
                      className={subjectDraft.color === color ? 'is-active' : ''}
                      style={{ background: color }}
                      onClick={() => setSubjectDraft((current) => ({ ...current, color }))}
                      aria-label={`Choose colour ${color}`}
                    >
                      {subjectDraft.color === color ? <Check size={11} /> : null}
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit" className="btn btn-secondary subject-add-btn">
                <Plus size={15} /> Add subject
              </button>
            </form>
          </section>
        </div>

        <aside className="settings-side">
          <section className="card settings-side-card">
            <SectionHead eyebrow="APPEARANCE" title="Theme" subtitle="Choose the mood you study in." icon={Palette} />
            <div className="theme-options">
              <button
                type="button"
                className={`theme-option ${data.profile.theme !== 'dark' ? 'is-active' : ''}`}
                onClick={() => {
                  saveProfile({ theme: 'light' })
                  push('Light theme enabled.', { variant: 'info' })
                }}
              >
                <span className="theme-preview theme-preview-light">
                  <span />
                  <span />
                  <span />
                </span>
                <span className="theme-option-label"><Sun size={14} /> Light</span>
                {data.profile.theme !== 'dark' ? <span className="theme-check"><Check size={11} /></span> : null}
              </button>
              <button
                type="button"
                className={`theme-option ${data.profile.theme === 'dark' ? 'is-active' : ''}`}
                onClick={() => {
                  saveProfile({ theme: 'dark' })
                  push('Dark theme enabled.', { variant: 'info' })
                }}
              >
                <span className="theme-preview theme-preview-dark">
                  <span />
                  <span />
                  <span />
                </span>
                <span className="theme-option-label"><Moon size={14} /> Dark</span>
                {data.profile.theme === 'dark' ? <span className="theme-check"><Check size={11} /></span> : null}
              </button>
            </div>
          </section>

          <section className="card settings-side-card">
            <SectionHead eyebrow="NOTIFICATIONS" title="Alerts & sound" subtitle="How SmartStudy keeps you on track." icon={Bell} />
            <div className="toggle-row">
              <div>
                <strong>Browser reminders</strong>
                <span>{permissionLabel}</span>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={enableNotifications}>
                {permission === 'granted' ? 'Send test' : 'Enable'}
              </button>
            </div>
            <div className="toggle-row">
              <div>
                <strong>Timer completion sound</strong>
                <span>Chime when a session ends</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.sound !== false}
                className={`switch ${preferences.sound !== false ? 'is-on' : ''}`}
                onClick={() => {
                  const next = preferences.sound === false
                  setPreferences((current) => ({ ...current, sound: next }))
                  savePreferences({ sound: next })
                }}
              >
                <span />
              </button>
            </div>
            <div className="toggle-row">
              <div>
                <strong>Daily reminder toasts</strong>
                <span>Show in-app reminders while open</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.notifications !== false}
                className={`switch ${preferences.notifications !== false ? 'is-on' : ''}`}
                onClick={() => {
                  const next = preferences.notifications === false
                  setPreferences((current) => ({ ...current, notifications: next }))
                  savePreferences({ notifications: next })
                }}
              >
                <span />
              </button>
            </div>
            <p className="settings-note">
              <Volume2 size={13} /> Reminders are checked while the app is open. Native background push
              would require a service worker and Firebase Cloud Messaging.
            </p>
          </section>

          <section className="card settings-side-card sync-card">
            <SectionHead
              eyebrow="ACCOUNT"
              title={isDemo ? 'Demo workspace' : 'Firebase account'}
              subtitle={isDemo ? 'Changes save on this device only.' : 'Changes sync across your devices.'}
              icon={isDemo ? HardDrive : Cloud}
            />
            <div className="account-box">
              <span className="avatar avatar-sm" style={{ background: data.profile.avatarColor }}>
                {initials(data.profile.name)}
              </span>
              <div>
                <strong>{data.profile.name || activeUser?.displayName || 'Student'}</strong>
                <span>{data.profile.email || activeUser?.email || 'No email added'}</span>
              </div>
              <span className={`sync-badge ${isDemo ? 'is-local' : syncStatus}`}>
                {isDemo ? <HardDrive size={12} /> : syncStatus === 'error' ? <CloudOff size={12} /> : <Cloud size={12} />}
                {syncLabel}
              </span>
            </div>
            {syncError ? <p className="form-error">{syncError}</p> : null}
            {isFirebaseConfigured ? (
              <div className="account-actions">
                {!isDemo ? (
                  <button type="button" className="btn btn-secondary btn-sm btn-full" onClick={resetPassword}>
                    <Mail size={14} /> Send password reset
                  </button>
                ) : (
                  <p className="settings-note">
                    <ShieldCheck size={13} /> Firebase is configured. Sign out of the demo to connect your
                    real account.
                  </p>
                )}
                <button type="button" className="btn btn-ghost btn-sm btn-full btn-danger-text" onClick={() => setConfirm('signout')}>
                  <LogOut size={14} /> {isDemo ? 'Exit demo & sign in' : 'Sign out'}
                </button>
              </div>
            ) : (
              <p className="settings-note">
                <CloudOff size={13} /> Firebase is not configured. Add your project values to{' '}
                <code>.env.local</code> and restart the dev server to enable cloud sync.
              </p>
            )}
          </section>

          <section className="card settings-side-card data-card">
            <SectionHead eyebrow="DATA" title="Your data" subtitle="Back up or reset your planner." icon={Database} />
            <button type="button" className="data-action" onClick={() => setConfirm('sample')}>
              <span className="data-action-icon tone-indigo"><RefreshCw size={16} /></span>
              <span>
                <strong>Load sample workspace</strong>
                <small>Replace current data with fresh demo content</small>
              </span>
            </button>
            <button type="button" className="data-action" onClick={() => setConfirm('clear')}>
              <span className="data-action-icon tone-rose"><Trash2 size={16} /></span>
              <span>
                <strong>Clear all planner data</strong>
                <small>Start with a completely blank planner</small>
              </span>
            </button>
            <p className="settings-note">
              <Sparkles size={13} /> Data is stored in {isDemo ? 'your browser' : 'Firestore under your account'}.
              {isDemo ? ' Set up Firebase to sync between devices.' : ' Firestore rules keep it private to you.'}
            </p>
          </section>
        </aside>
      </div>

      {confirm ? (
        <ConfirmDialog
          title={
            confirm === 'sample'
              ? 'Load the sample workspace?'
              : confirm === 'clear'
                ? 'Clear all planner data?'
                : confirm === 'signout'
                  ? 'Sign out of SmartStudy?'
                  : `Delete ${confirm.subject?.name || 'subject'}?`
          }
          message={
            confirm === 'sample'
              ? 'This replaces your current timetable, tasks, exams, sessions and planner with fresh sample data.'
              : confirm === 'clear'
                ? 'This removes every class, task, exam, reminder and focus session. This cannot be undone.'
                : confirm === 'signout'
                  ? 'You can sign back in at any time. Local demo data stays saved on this device.'
                  : 'The subject and all linked classes, tasks, exams, sessions and plan items will be removed.'
          }
          confirmLabel={
            confirm === 'sample' ? 'Load sample data' : confirm === 'clear' ? 'Clear everything' : confirm === 'signout' ? 'Sign out' : 'Delete subject'
          }
          onConfirm={handleConfirm}
          onClose={() => setConfirm(null)}
        />
      ) : null}
    </div>
  )
}
