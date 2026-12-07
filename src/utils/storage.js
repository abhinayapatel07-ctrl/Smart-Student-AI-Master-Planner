import { createBlankData, createSampleData } from '../data/sampleData'

const STORAGE_KEY = 'smartstudy-ai:planner:v2'
const DEMO_KEY = 'smartstudy-ai:demo:v2'

export function normalizeData(raw) {
  const base = createBlankData()
  if (!raw || typeof raw !== 'object') return base

  return {
    ...base,
    ...raw,
    profile: { ...base.profile, ...(raw.profile || {}) },
    preferences: { ...base.preferences, ...(raw.preferences || {}) },
    subjects: Array.isArray(raw.subjects) ? raw.subjects : [],
    timetable: Array.isArray(raw.timetable) ? raw.timetable : [],
    tasks: Array.isArray(raw.tasks) ? raw.tasks : [],
    exams: Array.isArray(raw.exams) ? raw.exams : [],
    sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
    reminders: Array.isArray(raw.reminders) ? raw.reminders : [],
    plan: {
      ...base.plan,
      ...(raw.plan || {}),
      items: Array.isArray(raw.plan?.items) ? raw.plan.items : [],
      insights: Array.isArray(raw.plan?.insights) ? raw.plan.insights : [],
    },
  }
}

export function loadLocalData(key = STORAGE_KEY) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return normalizeData(JSON.parse(raw))
  } catch (error) {
    console.warn('Could not read saved planner data.', error)
    return null
  }
}

export function saveLocalData(data, key = STORAGE_KEY) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (error) {
    console.warn('Could not save planner data locally.', error)
  }
}

export function clearLocalData(key = STORAGE_KEY) {
  try {
    localStorage.removeItem(key)
  } catch (error) {
    console.warn('Could not clear local planner data.', error)
  }
}

export function loadDemoData() {
  return loadLocalData(DEMO_KEY)
}

export function saveDemoData(data) {
  saveLocalData(data, DEMO_KEY)
}

export function ensureDemoData() {
  const existing = loadDemoData()
  if (existing) return existing
  const sample = createSampleData()
  saveDemoData(sample)
  return sample
}

export function resetDemoData() {
  const sample = createSampleData()
  saveDemoData(sample)
  return sample
}

export { STORAGE_KEY, DEMO_KEY }
