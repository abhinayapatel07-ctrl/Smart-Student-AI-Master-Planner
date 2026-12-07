import { useState } from 'react'
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Sparkles,
  Timer,
  UserRound,
  Zap,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
      <path fill="#4285F4" d="M21.6 12.23c0-.68-.06-1.36-.18-2.02H12v3.82h5.38a4.6 4.6 0 0 1-2 3.02v2.48h3.24c1.9-1.75 2.98-4.33 2.98-7.3Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.47l-3.24-2.48c-.9.6-2.05.96-3.38.96a5.9 5.9 0 0 1-5.54-4.08H3.1v2.56A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.46 13.93A6 6 0 0 1 6.15 12c0-.67.11-1.32.31-1.93V7.51H3.1A10 10 0 0 0 2 12c0 1.61.39 3.13 1.1 4.49l3.36-2.56Z" />
      <path fill="#EA4335" d="M12 5.99c1.47 0 2.79.5 3.82 1.49l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.9 5.51l3.36 2.56A5.9 5.9 0 0 1 12 5.99Z" />
    </svg>
  )
}

function friendlyError(error) {
  const code = error?.code || ''
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'That email and password combination doesn’t match an account.'
  }
  if (code.includes('email-already-in-use')) return 'An account with this email already exists. Try signing in.'
  if (code.includes('weak-password')) return 'Use at least 6 characters for your password.'
  if (code.includes('invalid-email')) return 'Enter a valid email address.'
  if (code.includes('too-many-requests')) return 'Too many attempts. Wait a moment and try again.'
  if (code.includes('popup-closed-by-user')) return 'Google sign-in was closed before it finished.'
  return error?.message || 'Something went wrong. Please try again.'
}

export default function Login() {
  const {
    isFirebaseConfigured,
    authBusy,
    enterDemo,
    signIn,
    signUp,
    signInWithGoogle,
    sendResetEmail,
  } = useApp()
  const { push } = useToast()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    try {
      if (mode === 'signup') {
        await signUp({ name: form.name, email: form.email, password: form.password })
        push('Account created. Your planner is ready.', { title: 'Welcome to SmartStudy' })
      } else {
        await signIn(form.email, form.password)
        push('Welcome back. Let’s make today count.', { title: 'Signed in' })
      }
    } catch (authFailure) {
      setError(friendlyError(authFailure))
    }
  }

  async function handleGoogle() {
    setError('')
    try {
      await signInWithGoogle()
    } catch (authFailure) {
      setError(friendlyError(authFailure))
    }
  }

  async function handleReset() {
    if (!form.email) {
      setError('Enter your email first, then request a reset link.')
      return
    }
    setError('')
    try {
      await sendResetEmail(form.email)
      push(`Password reset link sent to ${form.email}.`, { title: 'Check your inbox' })
    } catch (authFailure) {
      setError(friendlyError(authFailure))
    }
  }

  return (
    <div className="login-page">
      <div className="login-promo">
        <div className="login-promo-grid" />
        <div className="login-promo-orb login-promo-orb-one" />
        <div className="login-promo-orb login-promo-orb-two" />

        <div className="login-brand">
          <span className="brand-mark brand-mark-lg"><Sparkles size={23} /></span>
          <div>
            <strong>SmartStudy <span>AI</span></strong>
            <small>Student Master Planner</small>
          </div>
        </div>

        <div className="login-promo-copy">
          <span className="login-pill"><Zap size={13} /> Calmer college life, by design</span>
          <h1>Your entire student life, beautifully organised.</h1>
          <p>
            Classes, assignments, exams, focused study and gentle reminders — one intelligent
            dashboard that keeps the whole week in view.
          </p>
          <ul className="login-features">
            <li><span><CalendarClock size={16} /></span><div><strong>Smart timetable</strong><small>Every class, lab and free slot at a glance.</small></div></li>
            <li><span><Sparkles size={16} /></span><div><strong>AI study planner</strong><small>A realistic revision plan around your week.</small></div></li>
            <li><span><Timer size={16} /></span><div><strong>Pomodoro focus room</strong><small>Focused sessions logged automatically.</small></div></li>
            <li><span><GraduationCap size={16} /></span><div><strong>Exam countdowns</strong><small>Always know what is next and how ready you are.</small></div></li>
          </ul>
        </div>

        <div className="login-preview">
          <div className="login-preview-head">
            <span>This week</span>
            <span className="login-preview-badge"><Sparkles size={11} /> AI planned</span>
          </div>
          <div className="login-preview-stats">
            <div><span>Focus</span><strong>6h 40m</strong></div>
            <div><span>Streak</span><strong>8 days</strong></div>
            <div><span>Tasks done</span><strong>14</strong></div>
          </div>
          <div className="login-preview-bars">
            {[55, 78, 42, 90, 64, 30, 72].map((height, index) => (
              <span key={index} style={{ height: `${height}%` }} />
            ))}
          </div>
          <div className="login-preview-row">
            <span className="login-preview-dot" />
            <span>Data Structures exam <em>in 5 days</em></span>
            <span className="login-preview-progress">55%</span>
          </div>
        </div>

        <p className="login-promo-foot">
          <BookOpenCheck size={13} /> Built with React, Firebase and a lot of care for students.
        </p>
      </div>

      <div className="login-form-side">
        <div className="login-form-card">
          <div className="login-form-mobile-brand">
            <span className="brand-mark"><Sparkles size={19} /></span>
            <strong>SmartStudy <span>AI</span></strong>
          </div>

          <div className="login-heading">
            <span className="card-eyebrow">{isFirebaseConfigured ? 'WELCOME BACK' : 'READY TO EXPLORE?'}</span>
            <h2>{isFirebaseConfigured ? (mode === 'signup' ? 'Create your account' : 'Sign in to SmartStudy') : 'Try the full workspace'}</h2>
            <p>
              {isFirebaseConfigured
                ? 'Pick up where you left off — your planner is synced and waiting.'
                : 'Firebase is not configured yet, so the app is running locally. Explore everything with a realistic demo account.'}
            </p>
          </div>

          {!isFirebaseConfigured ? (
            <div className="login-demo-box">
              <div className="login-demo-icon"><Sparkles size={22} /></div>
              <h3>Demo workspace</h3>
              <p>
                Includes a timetable, assignments, upcoming exams, focus history and a full week of
                sample data. Changes save in your browser.
              </p>
              <button type="button" className="btn btn-primary btn-full" onClick={enterDemo}>
                Explore the demo <ArrowRight size={16} />
              </button>
              <div className="login-setup-note">
                <strong>Want cloud sync?</strong>
                <span>
                  Copy <code>.env.example</code> to <code>.env.local</code>, add your Firebase web config,
                  then restart the app.
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="login-tabs" role="tablist" aria-label="Authentication mode">
                <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'is-active' : ''} onClick={() => { setMode('login'); setError('') }}>
                  Sign in
                </button>
                <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'is-active' : ''} onClick={() => { setMode('signup'); setError('') }}>
                  Create account
                </button>
              </div>

              <button type="button" className="btn btn-google btn-full" onClick={handleGoogle} disabled={authBusy}>
                <GoogleIcon /> Continue with Google
              </button>

              <div className="login-divider"><span>or use your email</span></div>

              <form className="login-form" onSubmit={handleSubmit}>
                {mode === 'signup' ? (
                  <label className="login-field">
                    <span>Full name</span>
                    <div className="login-input-wrap">
                      <UserRound size={16} />
                      <input
                        type="text"
                        value={form.name}
                        onChange={(event) => update('name', event.target.value)}
                        placeholder="Aisha Verma"
                        autoComplete="name"
                        required
                      />
                    </div>
                  </label>
                ) : null}

                <label className="login-field">
                  <span>Email address</span>
                  <div className="login-input-wrap">
                    <Mail size={16} />
                    <input
                      type="email"
                      value={form.email}
                      onChange={(event) => update('email', event.target.value)}
                      placeholder="you@college.edu"
                      autoComplete="email"
                      required
                    />
                  </div>
                </label>

                <label className="login-field">
                  <span>Password</span>
                  <div className="login-input-wrap">
                    <Lock size={16} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={(event) => update('password', event.target.value)}
                      placeholder="At least 6 characters"
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      minLength={6}
                      required
                    />
                    <button type="button" className="login-eye" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>

                {mode === 'login' ? (
                  <button type="button" className="login-forgot" onClick={handleReset}>
                    Forgot password?
                  </button>
                ) : null}

                {error ? <p className="login-error">{error}</p> : null}

                <button type="submit" className="btn btn-primary btn-full login-submit" disabled={authBusy}>
                  {authBusy ? <span className="spinner" /> : null}
                  {mode === 'signup' ? 'Create my account' : 'Sign in'}
                  {!authBusy ? <ArrowRight size={16} /> : null}
                </button>
              </form>

              <div className="login-demo-link">
                <span>Just exploring?</span>
                <button type="button" onClick={enterDemo}>Open the demo workspace <ArrowRight size={13} /></button>
              </div>
            </>
          )}

          <div className="login-form-foot">
            <span><CheckCircle2 size={13} /> Private by default</span>
            <span>SmartStudy AI · v1.0</span>
          </div>
        </div>
      </div>
    </div>
  )
}
