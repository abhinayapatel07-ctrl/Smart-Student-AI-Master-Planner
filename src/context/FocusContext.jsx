import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useApp } from './AppContext'
import { useToast } from './ToastContext'

const FocusContext = createContext(null)
const MODES = ['focus', 'short', 'long']
const MODE_LABELS = { focus: 'Focus', short: 'Short break', long: 'Long break' }

function playChime() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return
    const context = new AudioContextClass()
    const notes = [523.25, 659.25, 783.99]
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      oscillator.connect(gain)
      gain.connect(context.destination)
      const start = context.currentTime + index * 0.16
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45)
      oscillator.start(start)
      oscillator.stop(start + 0.5)
    })
    setTimeout(() => context.close(), 1800)
  } catch {
    /* Audio is a nice-to-have; ignore unsupported browsers. */
  }
}

function notify(title, body) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    new Notification(title, { body })
  } catch {
    /* noop */
  }
}

export function FocusProvider({ children }) {
  const { data, addSession } = useApp()
  const { push } = useToast()
  const preferences = data?.preferences || {}
  const durations = useMemo(
    () => ({
      focus: Number(preferences.focusLength) || 25,
      short: Number(preferences.shortBreak) || 5,
      long: Number(preferences.longBreak) || 15,
    }),
    [preferences.focusLength, preferences.shortBreak, preferences.longBreak],
  )

  const [mode, setModeState] = useState('focus')
  const [totalSeconds, setTotalSeconds] = useState(durations.focus * 60)
  const [secondsLeft, setSecondsLeft] = useState(durations.focus * 60)
  const [running, setRunning] = useState(false)
  const [subjectId, setSubjectId] = useState('')
  const [roundsDone, setRoundsDone] = useState(0)
  const endsAtRef = useRef(null)
  const finishingRef = useRef(false)

  const durationFor = useCallback(
    (nextMode) => {
      const minutes = durations[nextMode] || durations.focus
      return minutes * 60
    },
    [durations],
  )

  // Keep the idle timer in sync if durations change in Settings.
  useEffect(() => {
    if (running) return
    const nextTotal = durationFor(mode)
    setTotalSeconds(nextTotal)
    setSecondsLeft((current) => (current > nextTotal ? nextTotal : current || nextTotal))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durations.focus, durations.short, durations.long])

  const reset = useCallback(() => {
    setRunning(false)
    endsAtRef.current = null
    const nextTotal = durationFor(mode)
    setTotalSeconds(nextTotal)
    setSecondsLeft(nextTotal)
  }, [durationFor, mode])

  const setMode = useCallback(
    (nextMode) => {
      if (!MODES.includes(nextMode)) return
      setRunning(false)
      endsAtRef.current = null
      setModeState(nextMode)
      const nextTotal = durationFor(nextMode)
      setTotalSeconds(nextTotal)
      setSecondsLeft(nextTotal)
    },
    [durationFor],
  )

  const finish = useCallback(() => {
    if (finishingRef.current) return
    finishingRef.current = true
    setRunning(false)
    endsAtRef.current = null

    if (mode === 'focus') {
      addSession({
        subjectId: subjectId || null,
        minutes: Math.round(totalSeconds / 60),
        mode: 'focus',
      })
      if (preferences.sound !== false) playChime()
      notify('Focus session complete 🎉', 'Take a short break — you earned it.')
      const nextRounds = roundsDone + 1
      const longAfter = Number(preferences.longBreakAfter) || 4
      if (nextRounds >= longAfter) {
        setRoundsDone(0)
        setModeState('long')
        const nextTotal = durations.long * 60
        setTotalSeconds(nextTotal)
        setSecondsLeft(nextTotal)
        push(`Focus session saved. Time for a ${durations.long}-minute long break.`, {
          title: 'Great focus!',
        })
      } else {
        setRoundsDone(nextRounds)
        setModeState('short')
        const nextTotal = durations.short * 60
        setTotalSeconds(nextTotal)
        setSecondsLeft(nextTotal)
        push(`Focus session saved. Take a ${durations.short}-minute break.`, {
          title: 'Great focus!',
        })
      }
    } else {
      if (preferences.sound !== false) playChime()
      notify('Break over', 'Ready for another focused round?')
      setModeState('focus')
      const nextTotal = durations.focus * 60
      setTotalSeconds(nextTotal)
      setSecondsLeft(nextTotal)
      push('Break complete. Ready for another round?', { title: 'Let’s focus' })
    }
    finishingRef.current = false
  }, [
    addSession,
    durations.focus,
    durations.long,
    durations.short,
    mode,
    preferences.longBreakAfter,
    preferences.sound,
    push,
    roundsDone,
    subjectId,
    totalSeconds,
  ])

  const start = useCallback(() => {
    if (running) return
    const safeSeconds = secondsLeft > 0 ? secondsLeft : durationFor(mode)
    endsAtRef.current = Date.now() + safeSeconds * 1000
    if (secondsLeft <= 0) {
      setSecondsLeft(safeSeconds)
      setTotalSeconds(safeSeconds)
    }
    setRunning(true)
  }, [durationFor, mode, running, secondsLeft])

  const pause = useCallback(() => {
    if (!running) return
    const remaining = Math.max(0, Math.ceil(((endsAtRef.current || Date.now()) - Date.now()) / 1000))
    setSecondsLeft(remaining)
    setRunning(false)
    endsAtRef.current = null
  }, [running])

  const skip = useCallback(() => {
    setRunning(false)
    endsAtRef.current = null
    if (mode === 'focus') {
      setMode('short')
    } else {
      setMode('focus')
    }
  }, [mode, setMode])

  const startSession = useCallback(
    ({ subjectId: nextSubjectId = '', minutes = null, autoStart = true } = {}) => {
      const nextMinutes = Number(minutes) || durations.focus
      const nextTotal = Math.round(nextMinutes * 60)
      setModeState('focus')
      setSubjectId(nextSubjectId || '')
      setTotalSeconds(nextTotal)
      setSecondsLeft(nextTotal)
      if (autoStart) {
        endsAtRef.current = Date.now() + nextTotal * 1000
        setRunning(true)
      } else {
        setRunning(false)
        endsAtRef.current = null
      }
    },
    [durations.focus],
  )

  // Accurate countdown that survives tab throttling by using an end timestamp.
  useEffect(() => {
    if (!running) return undefined
    const tick = () => {
      const remaining = Math.max(0, Math.ceil(((endsAtRef.current || Date.now()) - Date.now()) / 1000))
      setSecondsLeft(remaining)
      if (remaining <= 0) finish()
    }
    tick()
    const interval = setInterval(tick, 500)
    return () => clearInterval(interval)
  }, [running, finish])

  const progress = totalSeconds > 0 ? Math.min(1, Math.max(0, 1 - secondsLeft / totalSeconds)) : 0
  const displaySeconds = Math.max(0, secondsLeft)

  const value = useMemo(
    () => ({
      mode,
      modeLabel: MODE_LABELS[mode],
      running,
      secondsLeft: displaySeconds,
      totalSeconds,
      progress,
      subjectId,
      roundsDone,
      durations,
      setSubjectId,
      setMode,
      start,
      pause,
      reset,
      skip,
      startSession,
    }),
    [
      mode,
      running,
      displaySeconds,
      totalSeconds,
      progress,
      subjectId,
      roundsDone,
      durations,
      setMode,
      start,
      pause,
      reset,
      skip,
      startSession,
    ],
  )

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>
}

export function useFocusTimer() {
  const context = useContext(FocusContext)
  if (!context) throw new Error('useFocusTimer must be used inside FocusProvider')
  return context
}
