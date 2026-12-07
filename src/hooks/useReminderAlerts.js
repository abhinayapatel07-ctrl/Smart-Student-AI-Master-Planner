import { useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import { todayKey } from '../utils/date'

const FIRED_KEY = 'smartstudy-ai:reminders-fired'

function readFired() {
  try {
    return JSON.parse(localStorage.getItem(FIRED_KEY) || '{}')
  } catch {
    return {}
  }
}

function writeFired(value) {
  try {
    localStorage.setItem(FIRED_KEY, JSON.stringify(value))
  } catch {
    /* noop */
  }
}

/**
 * Checks every 30 seconds for an enabled reminder that matches the current
 * weekday and minute. A reminder fires once per day, with an in-app toast and
 * a native browser notification when permission has been granted.
 */
export function useReminderAlerts() {
  const { data } = useApp()
  const { push } = useToast()
  const reminders = data?.reminders

  useEffect(() => {
    if (!Array.isArray(reminders)) return undefined

    const check = () => {
      const now = new Date()
      const weekday = now.getDay()
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      const today = todayKey()
      const fired = readFired()
      let changed = false

      reminders.forEach((reminder) => {
        if (!reminder.enabled) return
        if (!Array.isArray(reminder.days) || !reminder.days.includes(weekday)) return
        if (reminder.time !== time) return
        const key = `${reminder.id}:${today}:${reminder.time}`
        if (fired[key]) return
        fired[key] = Date.now()
        changed = true
        push(reminder.title, { title: 'Daily reminder', variant: 'reminder', duration: 6000 })
        try {
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('SmartStudy reminder', { body: reminder.title })
          }
        } catch {
          /* notifications are optional */
        }
      })

      if (changed) {
        Object.keys(fired).forEach((key) => {
          if (!key.includes(today)) delete fired[key]
        })
        writeFired(fired)
      }
    }

    check()
    const interval = setInterval(check, 30000)
    return () => clearInterval(interval)
  }, [reminders, push])
}
