import React, { useState, useEffect } from 'react'
import { Download, X } from 'lucide-react'
import { triggerInstall, isPWAInstalled } from '../../utils/pwa'

export function InstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    // Don't show if already installed or dismissed
    if (isPWAInstalled() || dismissed) return

    // Check localStorage for previous dismissal
    const previouslyDismissed = localStorage.getItem('fie_install_dismissed')
    if (previouslyDismissed) return

    // Show prompt after 30 seconds
    const timer = setTimeout(() => {
      setShowPrompt(true)
    }, 30000)

    return () => clearTimeout(timer)
  }, [dismissed])

  const handleInstall = async () => {
    const installed = await triggerInstall()
    if (installed) {
      setShowPrompt(false)
    }
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    setDismissed(true)
    localStorage.setItem('fie_install_dismissed', 'true')
  }

  if (!showPrompt) return null

  return (
    <div className="fixed bottom-20 right-4 bg-slate-800 border border-slate-600 rounded-xl p-4 shadow-xl max-w-sm z-50">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-indigo-500/20 rounded-lg">
          <Download size={20} className="text-indigo-400" />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-semibold text-slate-200 mb-1">Install FIE</h4>
          <p className="text-xs text-slate-400 mb-3">
            Install for quick access and full offline support
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleInstall}
              className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            >
              Install
            </button>
            <button
              onClick={handleDismiss}
              className="px-3 py-1.5 text-slate-400 hover:text-slate-200 transition-all"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
