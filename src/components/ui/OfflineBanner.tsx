import React from 'react'
import { WifiOff, Wifi } from 'lucide-react'
import { useOnlineStatus } from '../../hooks/useOnlineStatus'

export function OfflineBanner() {
  const { isOnline, isOffline } = useOnlineStatus()

  if (isOnline) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-amber-500/90 text-amber-950 px-4 py-2 text-sm font-medium flex items-center justify-center gap-2 z-50">
      <WifiOff size={16} />
      <span>You're offline - Working with cached data</span>
    </div>
  )
}

export function OnlineIndicator() {
  const { isOnline } = useOnlineStatus()

  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
      <span className="text-xs text-slate-500">{isOnline ? 'Online' : 'Offline'}</span>
    </div>
  )
}
