import { CalendarClock, GraduationCap, LayoutDashboard, ListChecks, Settings, Sparkles, Timer, BellRing, BarChart3 } from 'lucide-react'

export const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'timetable', label: 'Timetable', icon: CalendarClock },
      { id: 'tasks', label: 'Tasks & Assignments', icon: ListChecks, badge: 'tasks' },
      { id: 'planner', label: 'AI Study Plan', icon: Sparkles, badge: 'ai' },
    ],
  },
  {
    label: 'Stay on track',
    items: [
      { id: 'focus', label: 'Focus Timer', icon: Timer },
      { id: 'exams', label: 'Exam Countdown', icon: GraduationCap, badge: 'exams' },
      { id: 'reminders', label: 'Daily Reminders', icon: BellRing, badge: 'reminders' },
      { id: 'analytics', label: 'Progress Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Account',
    items: [{ id: 'settings', label: 'Settings', icon: Settings }],
  },
]

export const PAGE_META = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Everything you need for a focused day.',
  },
  timetable: {
    title: 'Smart Timetable',
    subtitle: 'Your weekly classes, labs and tutorials in one view.',
  },
  tasks: {
    title: 'Tasks & Assignments',
    subtitle: 'Capture everything and finish it before the deadline.',
  },
  planner: {
    title: 'AI Study Planner',
    subtitle: 'A personalised revision plan built around your real week.',
  },
  focus: {
    title: 'Focus Timer',
    subtitle: 'Pomodoro sessions that turn good intentions into progress.',
  },
  exams: {
    title: 'Exam Countdown',
    subtitle: 'Know exactly what is coming and how ready you are.',
  },
  reminders: {
    title: 'Daily Reminders',
    subtitle: 'Gentle nudges that keep your routine on track.',
  },
  analytics: {
    title: 'Progress Analytics',
    subtitle: 'See the habits behind your study momentum.',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Profile, study preferences and your data.',
  },
}

export const PAGE_IDS = Object.keys(PAGE_META)
