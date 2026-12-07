import { Sparkles } from 'lucide-react'

export default function EmptyState({ icon: Icon = Sparkles, title, message, action = null, compact = false }) {
  return (
    <div className={`empty-state ${compact ? 'empty-state-compact' : ''}`}>
      <span className="empty-icon">
        <Icon size={22} />
      </span>
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  )
}
