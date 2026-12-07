import { useCallback, useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { ToastProvider } from './context/ToastContext'
import { AppProvider, useApp } from './context/AppContext'
import { FocusProvider } from './context/FocusContext'
import Layout from './components/layout/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Timetable from './pages/Timetable'
import Tasks from './pages/Tasks'
import StudyPlanner from './pages/StudyPlanner'
import Focus from './pages/Focus'
import Exams from './pages/Exams'
import Reminders from './pages/Reminders'
import Analytics from './pages/Analytics'
import Settings from './pages/Settings'
import { PAGE_IDS } from './components/layout/navigation'

function SplashScreen() {
  return (
    <div className="splash-screen">
      <div className="splash-logo">
        <Sparkles size={26} />
      </div>
      <div>
        <strong>SmartStudy AI</strong>
        <span>Preparing your planner…</span>
      </div>
      <div className="splash-bar">
        <span />
      </div>
    </div>
  )
}

function PlannerApp() {
  const { activeUser, data, authReady, loading } = useApp()
  const [page, setPage] = useState('dashboard')
  const theme = data?.profile?.theme || 'light'

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    if (!PAGE_IDS.includes(page)) setPage('dashboard')
  }, [page])

  const navigate = useCallback((nextPage) => {
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  if (!authReady || (loading && !data)) return <SplashScreen />
  if (!activeUser) return <Login />
  if (!data) return <SplashScreen />

  const pages = {
    dashboard: <Dashboard onNavigate={navigate} />,
    timetable: <Timetable />,
    tasks: <Tasks />,
    planner: <StudyPlanner onNavigate={navigate} />,
    focus: <Focus onNavigate={navigate} />,
    exams: <Exams onNavigate={navigate} />,
    reminders: <Reminders />,
    analytics: <Analytics onNavigate={navigate} />,
    settings: <Settings />,
  }

  return (
    <Layout page={page} onNavigate={navigate}>
      {pages[page] || <Dashboard onNavigate={navigate} />}
    </Layout>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <FocusProvider>
          <PlannerApp />
        </FocusProvider>
      </AppProvider>
    </ToastProvider>
  )
}
