import { useEffect, useState } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { useReminderAlerts } from '../../hooks/useReminderAlerts'
import { PAGE_META } from './navigation'

export default function Layout({ page, onNavigate, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  useReminderAlerts()

  useEffect(() => {
    setSidebarOpen(false)
    const meta = PAGE_META[page] || PAGE_META.dashboard
    document.title = `${meta.title} · SmartStudy AI`
  }, [page])

  return (
    <div className="app-shell">
      <Sidebar
        activePage={page}
        onNavigate={onNavigate}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="app-main">
        <Topbar page={page} onOpenNav={() => setSidebarOpen(true)} onNavigate={onNavigate} />
        <main className="page-content">
          <div className="page-transition" key={page}>
            {children}
          </div>
        </main>
        <footer className="app-footer">
          <span>SmartStudy AI · Built for calmer, more consistent studying.</span>
          <span className="app-footer-tip">Tip: press “N” to add a task anywhere.</span>
        </footer>
      </div>
    </div>
  )
}
