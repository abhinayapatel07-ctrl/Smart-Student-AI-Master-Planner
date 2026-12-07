import { addDays, toDateKey } from '../utils/date'
import { generateStudyPlan } from '../utils/planner'

export const SUBJECT_COLORS = [
  '#6366f1',
  '#0ea5e9',
  '#14b8a6',
  '#f59e0b',
  '#f43f5e',
  '#8b5cf6',
  '#10b981',
  '#ec4899',
]

export const DEFAULT_PREFERENCES = {
  weekdayHours: 4,
  weekendHours: 6,
  focusLength: 25,
  shortBreak: 5,
  longBreak: 15,
  longBreakAfter: 4,
  dailyGoalMinutes: 120,
  notifications: true,
  sound: true,
}

export const DEFAULT_PROFILE = {
  name: 'Student',
  email: '',
  college: '',
  course: '',
  year: '',
  theme: 'light',
  avatarColor: '#5b5bd6',
}

export function createBlankData() {
  return {
    version: 2,
    profile: { ...DEFAULT_PROFILE },
    preferences: { ...DEFAULT_PREFERENCES },
    subjects: [],
    timetable: [],
    tasks: [],
    exams: [],
    sessions: [],
    reminders: [],
    plan: {
      generatedAt: null,
      items: [],
      insights: [],
      summary: '',
    },
  }
}

const dateFromOffset = (offset) => toDateKey(addDays(new Date(), offset))

/**
 * Rich demo content so the app looks and behaves like a real student account
 * on first load. Every date is generated relative to today, so the dashboard is
 * never stale.
 */
export function createSampleData() {
  const subjects = [
    {
      id: 'sub-dsa',
      name: 'Data Structures',
      code: 'CS301',
      faculty: 'Dr. Meera Sharma',
      color: '#6366f1',
    },
    {
      id: 'sub-os',
      name: 'Operating Systems',
      code: 'CS302',
      faculty: 'Prof. Arjun Iyer',
      color: '#0ea5e9',
    },
    {
      id: 'sub-dbms',
      name: 'Database Systems',
      code: 'CS303',
      faculty: 'Ms. Kavya Patel',
      color: '#14b8a6',
    },
    {
      id: 'sub-cn',
      name: 'Computer Networks',
      code: 'CS304',
      faculty: 'Dr. Rohan Nair',
      color: '#f59e0b',
    },
    {
      id: 'sub-math',
      name: 'Discrete Mathematics',
      code: 'MA305',
      faculty: 'Dr. Ananya Bose',
      color: '#f43f5e',
    },
  ]

  const timetable = [
    // Monday
    { id: 'tt-1', subjectId: 'sub-dsa', day: 1, start: '09:00', end: '10:30', room: 'Room 204', type: 'Lecture' },
    { id: 'tt-2', subjectId: 'sub-os', day: 1, start: '11:00', end: '12:30', room: 'Room 112', type: 'Lecture' },
    { id: 'tt-3', subjectId: 'sub-math', day: 1, start: '14:00', end: '15:30', room: 'Room 301', type: 'Tutorial' },
    // Tuesday
    { id: 'tt-4', subjectId: 'sub-dbms', day: 2, start: '10:00', end: '11:30', room: 'Room 108', type: 'Lecture' },
    { id: 'tt-5', subjectId: 'sub-dsa', day: 2, start: '13:00', end: '15:00', room: 'Lab 3', type: 'Lab' },
    // Wednesday
    { id: 'tt-6', subjectId: 'sub-cn', day: 3, start: '09:00', end: '10:30', room: 'Room 205', type: 'Lecture' },
    { id: 'tt-7', subjectId: 'sub-dsa', day: 3, start: '11:00', end: '12:30', room: 'Room 204', type: 'Lecture' },
    { id: 'tt-8', subjectId: 'sub-dbms', day: 3, start: '15:00', end: '16:30', room: 'Lab 1', type: 'Lab' },
    // Thursday
    { id: 'tt-9', subjectId: 'sub-os', day: 4, start: '10:00', end: '11:30', room: 'Room 112', type: 'Lecture' },
    { id: 'tt-10', subjectId: 'sub-dbms', day: 4, start: '13:00', end: '14:30', room: 'Room 108', type: 'Tutorial' },
    { id: 'tt-11', subjectId: 'sub-math', day: 4, start: '15:00', end: '16:30', room: 'Room 301', type: 'Lecture' },
    // Friday
    { id: 'tt-12', subjectId: 'sub-cn', day: 5, start: '09:00', end: '10:30', room: 'Lab 2', type: 'Lab' },
    { id: 'tt-13', subjectId: 'sub-cn', day: 5, start: '11:00', end: '12:30', room: 'Room 205', type: 'Lecture' },
    { id: 'tt-14', subjectId: 'sub-os', day: 5, start: '14:00', end: '15:30', room: 'Room 112', type: 'Tutorial' },
  ]

  const tasks = [
    {
      id: 'task-1',
      title: 'DSA Problem Set 4 — Trees & Graphs',
      subjectId: 'sub-dsa',
      category: 'assignment',
      priority: 'high',
      due: dateFromOffset(2),
      estimate: 90,
      completed: false,
      notes: 'Focus on BFS/DFS traversal questions and the two graph proofs.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task-2',
      title: 'OS Lab Report — CPU Scheduling',
      subjectId: 'sub-os',
      category: 'assignment',
      priority: 'high',
      due: dateFromOffset(4),
      estimate: 120,
      completed: false,
      notes: 'Include FCFS, SJF and Round Robin comparison charts.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task-3',
      title: 'Revise normalization (3NF & BCNF)',
      subjectId: 'sub-dbms',
      category: 'task',
      priority: 'high',
      due: dateFromOffset(1),
      estimate: 45,
      completed: false,
      notes: '',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task-4',
      title: 'Read Chapter 6 — Deadlocks',
      subjectId: 'sub-os',
      category: 'task',
      priority: 'medium',
      due: dateFromOffset(3),
      estimate: 50,
      completed: false,
      notes: 'Make a one-page summary of Banker’s algorithm.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task-5',
      title: 'Subnetting practice — 20 questions',
      subjectId: 'sub-cn',
      category: 'task',
      priority: 'medium',
      due: dateFromOffset(5),
      estimate: 60,
      completed: false,
      notes: '',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task-6',
      title: 'Discrete Math tutorial sheet 8',
      subjectId: 'sub-math',
      category: 'assignment',
      priority: 'low',
      due: dateFromOffset(6),
      estimate: 75,
      completed: false,
      notes: 'Question 4 is optional — check with Dr. Bose.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task-7',
      title: 'Submit DBMS ER-diagram assignment',
      subjectId: 'sub-dbms',
      category: 'assignment',
      priority: 'medium',
      due: dateFromOffset(-1),
      estimate: 45,
      completed: true,
      notes: '',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task-8',
      title: 'DSA quiz — hashing',
      subjectId: 'sub-dsa',
      category: 'task',
      priority: 'medium',
      due: dateFromOffset(-2),
      estimate: 30,
      completed: true,
      notes: '',
      createdAt: new Date().toISOString(),
    },
  ]

  const exams = [
    {
      id: 'exam-1',
      subjectId: 'sub-dsa',
      title: 'Data Structures — Mid Semester',
      date: dateFromOffset(5),
      time: '10:00',
      room: 'Hall B',
      type: 'Mid-semester',
      prep: 55,
      syllabus: 'Trees, graphs, hashing, heaps and complexity analysis',
    },
    {
      id: 'exam-2',
      subjectId: 'sub-dbms',
      title: 'Database Systems — Unit Test 3',
      date: dateFromOffset(9),
      time: '14:00',
      room: 'Room 108',
      type: 'Unit test',
      prep: 35,
      syllabus: 'Normalization, transactions, indexing and query optimization',
    },
    {
      id: 'exam-3',
      subjectId: 'sub-os',
      title: 'Operating Systems — Final',
      date: dateFromOffset(16),
      time: '09:30',
      room: 'Hall A',
      type: 'Final exam',
      prep: 20,
      syllabus: 'Scheduling, deadlocks, memory management, file systems',
    },
    {
      id: 'exam-4',
      subjectId: 'sub-cn',
      title: 'Computer Networks — Quiz 2',
      date: dateFromOffset(23),
      time: '11:00',
      room: 'Room 205',
      type: 'Quiz',
      prep: 10,
      syllabus: 'TCP/IP, subnetting, routing algorithms',
    },
  ]

  const sessionPlan = [
    { offset: 0, minutes: 50, subjectId: 'sub-dsa', hour: 18 },
    { offset: -1, minutes: 75, subjectId: 'sub-dbms', hour: 19 },
    { offset: -2, minutes: 45, subjectId: 'sub-os', hour: 17 },
    { offset: -3, minutes: 90, subjectId: 'sub-dsa', hour: 18 },
    { offset: -4, minutes: 25, subjectId: 'sub-cn', hour: 20 },
    { offset: -5, minutes: 60, subjectId: 'sub-math', hour: 16 },
    { offset: -6, minutes: 40, subjectId: 'sub-dbms', hour: 18 },
    { offset: -7, minutes: 55, subjectId: 'sub-dsa', hour: 19 },
    { offset: -8, minutes: 30, subjectId: 'sub-os', hour: 17 },
    { offset: -10, minutes: 45, subjectId: 'sub-cn', hour: 18 },
    { offset: -11, minutes: 70, subjectId: 'sub-dsa', hour: 20 },
    { offset: -12, minutes: 25, subjectId: 'sub-math', hour: 16 },
  ]

  const sessions = sessionPlan.map((session, index) => ({
    id: `session-${index + 1}`,
    subjectId: session.subjectId,
    minutes: session.minutes,
    mode: 'focus',
    date: dateFromOffset(session.offset),
    completedAt: new Date(
      addDays(new Date(), session.offset).setHours(session.hour, 30, 0, 0),
    ).toISOString(),
  }))

  const reminders = [
    {
      id: 'rem-1',
      title: 'Morning revision — DBMS',
      time: '07:30',
      days: [1, 2, 3, 4, 5],
      enabled: true,
      tone: 'study',
    },
    {
      id: 'rem-2',
      title: 'Submit DSA Problem Set 4',
      time: '18:00',
      days: [1, 2, 3, 4, 5],
      enabled: true,
      tone: 'deadline',
    },
    {
      id: 'rem-3',
      title: 'Evening reset — 15 min walk',
      time: '19:30',
      days: [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
      tone: 'wellness',
    },
    {
      id: 'rem-4',
      title: 'Plan tomorrow in SmartStudy',
      time: '21:30',
      days: [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
      tone: 'planning',
    },
  ]

  const data = {
    ...createBlankData(),
    profile: {
      name: 'Aisha Verma',
      email: 'aisha.verma@example.com',
      college: 'Northbridge Institute of Technology',
      course: 'B.Tech Computer Science',
      year: '3rd Year · Semester 5',
      theme: 'light',
      avatarColor: '#5b5bd6',
    },
    subjects,
    timetable,
    tasks,
    exams,
    sessions,
    reminders,
  }

  // Start the demo with a realistic, freshly generated AI plan.
  return { ...data, plan: generateStudyPlan(data) }
}
