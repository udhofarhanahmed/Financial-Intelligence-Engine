import React from 'react'
import { Inbox, Upload, FileText } from 'lucide-react'

interface EmptyStateProps {
  icon?: 'inbox' | 'upload' | 'file'
  title: string
  description: string
  action?: {
    label: string
    onClick: () => void
    icon?: React.ReactNode
  }
}

export function EmptyState({ icon = 'inbox', title, description, action }: EmptyStateProps) {
  const icons = {
    inbox: <Inbox size={48} className="text-slate-600" />,
    upload: <Upload size={48} className="text-slate-600" />,
    file: <FileText size={48} className="text-slate-600" />,
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="mb-4">{icons[icon]}</div>
      <h3 className="text-lg font-semibold text-slate-200 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 max-w-md mb-6">{description}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2.5 rounded-lg text-sm font-semibold transition-all"
        >
          {action.icon}
          {action.label}
        </button>
      )}
    </div>
  )
}
