import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db, googleProvider, isFirebaseConfigured } from '../firebase'
import { createBlankData, createSampleData } from '../data/sampleData'
import {
  ensureDemoData,
  loadDemoData,
  normalizeData,
  resetDemoData,
  saveDemoData,
} from '../utils/storage'
import { createId } from '../utils/id'
import { todayKey } from '../utils/date'
import { useToast } from './ToastContext'

const AppContext = createContext(null)
const DEMO_MODE_KEY = 'smartstudy-ai:demo-session'

const DEMO_USER = {
  uid: 'demo-student',
  displayName: 'Aisha Verma',
  email: 'demo@smartstudy.local',
  isDemo: true,
}

function getInitialDemoSession() {
  if (!isFirebaseConfigured) return true
  try {
    return localStorage.getItem(DEMO_MODE_KEY) === '1'
  } catch {
    return false
  }
}

export function AppProvider({ children }) {
  const { push } = useToast()
  const startInDemo = getInitialDemoSession()
  const [demoUser, setDemoUser] = useState(startInDemo ? DEMO_USER : null)
  const [firebaseUser, setFirebaseUser] = useState(null)
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured)
  const [data, setData] = useState(() => (startInDemo ? ensureDemoData() : null))
  const [loading, setLoading] = useState(isFirebaseConfigured)
  const [syncStatus, setSyncStatus] = useState(startInDemo ? 'local' : 'idle')
  const [syncError, setSyncError] = useState('')
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const hydratedRef = useRef(false)
  const lastSavedRef = useRef('')
  const saveTimerRef = useRef(null)
  const demoRef = useRef(demoUser)

  useEffect(() => {
    demoRef.current = demoUser
  }, [demoUser])

  // Follow Firebase Authentication (when configured).
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return undefined
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user)
      setAuthReady(true)
    })
    return unsubscribe
  }, [])

  // Load + subscribe to the signed-in student's Firestore document.
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !firebaseUser || demoUser) return undefined

    let active = true
    let unsubscribeSnapshot = null
    setLoading(true)
    setSyncError('')
    hydratedRef.current = false
    const ref = doc(db, 'planners', firebaseUser.uid)

    async function boot() {
      try {
        const snapshot = await getDoc(ref)
        let initialData
        if (!snapshot.exists()) {
          const sample = createSampleData()
          sample.profile = {
            ...sample.profile,
            name: firebaseUser.displayName || 'Student',
            email: firebaseUser.email || '',
          }
          initialData = normalizeData(sample)
          lastSavedRef.current = JSON.stringify(initialData)
          await setDoc(ref, { ...initialData, updatedAt: serverTimestamp() })
        } else {
          const raw = snapshot.data()
          delete raw.updatedAt
          initialData = normalizeData(raw)
          lastSavedRef.current = JSON.stringify(initialData)
        }
        if (!active) return
        setData(initialData)
        hydratedRef.current = true
        setLoading(false)
        setSyncStatus('saved')

        unsubscribeSnapshot = onSnapshot(
          ref,
          (liveSnapshot) => {
            if (!active || !liveSnapshot.exists() || liveSnapshot.metadata.hasPendingWrites) return
            const raw = liveSnapshot.data()
            delete raw.updatedAt
            const next = normalizeData(raw)
            const serialized = JSON.stringify(next)
            if (serialized === lastSavedRef.current) return
            lastSavedRef.current = serialized
            setData(next)
            setSyncStatus('saved')
          },
          (error) => {
            if (!active) return
            console.error('Firestore live sync failed', error)
            setSyncError(error.message)
            setSyncStatus('error')
          },
        )
      } catch (error) {
        if (!active) return
        console.error('Could not load Firestore planner', error)
        setSyncError(error.message)
        setSyncStatus('error')
        setLoading(false)
      }
    }

    boot()

    return () => {
      active = false
      if (unsubscribeSnapshot) unsubscribeSnapshot()
    }
  }, [firebaseUser, demoUser])

  // Persist: demo mode -> localStorage, Firebase -> debounced Firestore writes.
  useEffect(() => {
    if (!data) return undefined

    if (demoUser) {
      saveDemoData(data)
      setSyncStatus('local')
      return undefined
    }

    if (!firebaseUser || !isFirebaseConfigured || !hydratedRef.current) return undefined

    const serialized = JSON.stringify(data)
    if (serialized === lastSavedRef.current) return undefined

    setSyncStatus('saving')
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(async () => {
      try {
        lastSavedRef.current = serialized
        await setDoc(doc(db, 'planners', firebaseUser.uid), {
          ...data,
          updatedAt: serverTimestamp(),
        })
        setSyncStatus('saved')
      } catch (error) {
        console.error('Could not save planner', error)
        setSyncError(error.message)
        setSyncStatus('error')
      }
    }, 750)

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [data, demoUser, firebaseUser])

  const update = useCallback((updater) => {
    setData((previous) => {
      if (!previous) return previous
      return typeof updater === 'function' ? updater(previous) : { ...previous, ...updater }
    })
  }, [])

  const saveTask = useCallback(
    (task) => {
      update((previous) => {
        const exists = previous.tasks.some((item) => item.id === task.id)
        const nextTask = { ...task, id: task.id || createId('task') }
        return {
          ...previous,
          tasks: exists
            ? previous.tasks.map((item) => (item.id === nextTask.id ? nextTask : item))
            : [nextTask, ...previous.tasks],
        }
      })
    },
    [update],
  )

  const deleteTask = useCallback(
    (id) => update((previous) => ({ ...previous, tasks: previous.tasks.filter((task) => task.id !== id) })),
    [update],
  )

  const toggleTask = useCallback(
    (id) =>
      update((previous) => ({
        ...previous,
        tasks: previous.tasks.map((task) =>
          task.id === id
            ? { ...task, completed: !task.completed, completedAt: !task.completed ? new Date().toISOString() : null }
            : task,
        ),
      })),
    [update],
  )

  const saveClass = useCallback(
    (entry) => {
      update((previous) => {
        const exists = previous.timetable.some((item) => item.id === entry.id)
        const nextEntry = { ...entry, id: entry.id || createId('class') }
        return {
          ...previous,
          timetable: exists
            ? previous.timetable.map((item) => (item.id === nextEntry.id ? nextEntry : item))
            : [...previous.timetable, nextEntry],
        }
      })
    },
    [update],
  )

  const deleteClass = useCallback(
    (id) => update((previous) => ({ ...previous, timetable: previous.timetable.filter((entry) => entry.id !== id) })),
    [update],
  )

  const saveExam = useCallback(
    (exam) => {
      update((previous) => {
        const exists = previous.exams.some((item) => item.id === exam.id)
        const nextExam = { ...exam, id: exam.id || createId('exam') }
        return {
          ...previous,
          exams: exists
            ? previous.exams.map((item) => (item.id === nextExam.id ? nextExam : item))
            : [...previous.exams, nextExam],
        }
      })
    },
    [update],
  )

  const deleteExam = useCallback(
    (id) => update((previous) => ({ ...previous, exams: previous.exams.filter((exam) => exam.id !== id) })),
    [update],
  )

  const saveReminder = useCallback(
    (reminder) => {
      update((previous) => {
        const exists = previous.reminders.some((item) => item.id === reminder.id)
        const nextReminder = { ...reminder, id: reminder.id || createId('reminder') }
        return {
          ...previous,
          reminders: exists
            ? previous.reminders.map((item) => (item.id === nextReminder.id ? nextReminder : item))
            : [...previous.reminders, nextReminder],
        }
      })
    },
    [update],
  )

  const deleteReminder = useCallback(
    (id) =>
      update((previous) => ({ ...previous, reminders: previous.reminders.filter((reminder) => reminder.id !== id) })),
    [update],
  )

  const toggleReminder = useCallback(
    (id) =>
      update((previous) => ({
        ...previous,
        reminders: previous.reminders.map((reminder) =>
          reminder.id === id ? { ...reminder, enabled: !reminder.enabled } : reminder,
        ),
      })),
    [update],
  )

  const saveSubject = useCallback(
    (subject) => {
      update((previous) => {
        const exists = previous.subjects.some((item) => item.id === subject.id)
        const nextSubject = { ...subject, id: subject.id || createId('subject') }
        return {
          ...previous,
          subjects: exists
            ? previous.subjects.map((item) => (item.id === nextSubject.id ? nextSubject : item))
            : [...previous.subjects, nextSubject],
        }
      })
    },
    [update],
  )

  const deleteSubject = useCallback(
    (id) =>
      update((previous) => ({
        ...previous,
        subjects: previous.subjects.filter((subject) => subject.id !== id),
        timetable: previous.timetable.filter((entry) => entry.subjectId !== id),
        tasks: previous.tasks.filter((task) => task.subjectId !== id),
        exams: previous.exams.filter((exam) => exam.subjectId !== id),
        sessions: previous.sessions.filter((session) => session.subjectId !== id),
        plan: {
          ...previous.plan,
          items: (previous.plan.items || []).filter((item) => item.subjectId !== id),
        },
      })),
    [update],
  )

  const addSession = useCallback(
    (session) =>
      update((previous) => ({
        ...previous,
        sessions: [
          {
            id: createId('session'),
            date: todayKey(),
            mode: 'focus',
            completedAt: new Date().toISOString(),
            ...session,
          },
          ...previous.sessions,
        ],
      })),
    [update],
  )

  const saveProfile = useCallback(
    (profile) => update((previous) => ({ ...previous, profile: { ...previous.profile, ...profile } })),
    [update],
  )

  const savePreferences = useCallback(
    (preferences) =>
      update((previous) => ({ ...previous, preferences: { ...previous.preferences, ...preferences } })),
    [update],
  )

  const savePlan = useCallback((plan) => update((previous) => ({ ...previous, plan })), [update])

  const togglePlanItem = useCallback(
    (id) =>
      update((previous) => {
        const item = (previous.plan.items || []).find((entry) => entry.id === id)
        if (!item) return previous

        if (!item.done) {
          const sessionId = createId('session')
          return {
            ...previous,
            plan: {
              ...previous.plan,
              items: previous.plan.items.map((entry) =>
                entry.id === id ? { ...entry, done: true, loggedSessionId: sessionId } : entry,
              ),
            },
            sessions: [
              {
                id: sessionId,
                subjectId: item.subjectId,
                minutes: item.duration,
                mode: 'plan',
                date: todayKey(),
                completedAt: new Date().toISOString(),
              },
              ...previous.sessions,
            ],
          }
        }

        return {
          ...previous,
          plan: {
            ...previous.plan,
            items: previous.plan.items.map((entry) =>
              entry.id === id ? { ...entry, done: false, loggedSessionId: null } : entry,
            ),
          },
          sessions: previous.sessions.filter((session) => session.id !== item.loggedSessionId),
        }
      }),
    [update],
  )

  const loadSampleData = useCallback(() => {
    const sample = resetDemoData()
    setData(sample)
    return sample
  }, [])

  const clearAllData = useCallback(() => {
    const blank = createBlankData()
    const currentName = demoRef.current?.displayName || firebaseUser?.displayName || 'Student'
    blank.profile = {
      ...blank.profile,
      name: currentName,
      email: demoRef.current?.isDemo ? '' : firebaseUser?.email || '',
    }
    setData(blank)
    return blank
  }, [firebaseUser])

  const signIn = useCallback(async (email, password) => {
    if (!isFirebaseConfigured || !auth) throw new Error('Firebase is not configured. Use demo mode instead.')
    setAuthBusy(true)
    setAuthError('')
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch (error) {
      setAuthError(error.message)
      throw error
    } finally {
      setAuthBusy(false)
    }
  }, [])

  const signUp = useCallback(async ({ name, email, password }) => {
    if (!isFirebaseConfigured || !auth) throw new Error('Firebase is not configured. Use demo mode instead.')
    setAuthBusy(true)
    setAuthError('')
    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password)
      if (name) await updateProfile(credential.user, { displayName: name })
    } catch (error) {
      setAuthError(error.message)
      throw error
    } finally {
      setAuthBusy(false)
    }
  }, [])

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error('Firebase is not configured. Use demo mode instead.')
    }
    setAuthBusy(true)
    setAuthError('')
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (error) {
      setAuthError(error.message)
      throw error
    } finally {
      setAuthBusy(false)
    }
  }, [])

  const sendResetEmail = useCallback(async (email) => {
    if (!isFirebaseConfigured || !auth) throw new Error('Firebase is not configured.')
    await sendPasswordResetEmail(auth, email)
  }, [])

  const enterDemo = useCallback(() => {
    try {
      localStorage.setItem(DEMO_MODE_KEY, '1')
    } catch {
      /* storage may be unavailable */
    }
    setDemoUser(DEMO_USER)
    setData(loadDemoData() || ensureDemoData())
    setAuthError('')
    setLoading(false)
  }, [])

  const signOutUser = useCallback(async () => {
    try {
      localStorage.removeItem(DEMO_MODE_KEY)
    } catch {
      /* noop */
    }
    setDemoUser(null)
    setData(null)
    hydratedRef.current = false
    lastSavedRef.current = ''
    if (isFirebaseConfigured && auth && firebaseUser) {
      await signOut(auth)
    }
    push('You have been signed out.', { variant: 'info' })
  }, [firebaseUser, push])

  const activeUser = demoUser || firebaseUser
  const isDemo = Boolean(demoUser)

  const value = useMemo(
    () => ({
      data,
      activeUser,
      isDemo,
      isFirebaseConfigured,
      authReady,
      loading,
      syncStatus,
      syncError,
      authError,
      authBusy,
      enterDemo,
      signIn,
      signUp,
      signInWithGoogle,
      sendResetEmail,
      signOutUser,
      saveTask,
      deleteTask,
      toggleTask,
      saveClass,
      deleteClass,
      saveExam,
      deleteExam,
      saveReminder,
      deleteReminder,
      toggleReminder,
      saveSubject,
      deleteSubject,
      addSession,
      saveProfile,
      savePreferences,
      savePlan,
      togglePlanItem,
      loadSampleData,
      clearAllData,
    }),
    [
      data,
      activeUser,
      isDemo,
      authReady,
      loading,
      syncStatus,
      syncError,
      authError,
      authBusy,
      enterDemo,
      signIn,
      signUp,
      signInWithGoogle,
      sendResetEmail,
      signOutUser,
      saveTask,
      deleteTask,
      toggleTask,
      saveClass,
      deleteClass,
      saveExam,
      deleteExam,
      saveReminder,
      deleteReminder,
      toggleReminder,
      saveSubject,
      deleteSubject,
      addSession,
      saveProfile,
      savePreferences,
      savePlan,
      togglePlanItem,
      loadSampleData,
      clearAllData,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}
