import React from 'react'
import { Zap, Layers } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { OfflineBanner, OnlineIndicator } from '../ui/OfflineBanner'
import { InstallPrompt } from '../ui/InstallPrompt'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { FinancialMetrics, RawDataRow, ColumnMapping, ToastMessage, SavedProject } from '../../types'

interface AppLayoutProps {
  children: React.ReactNode
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  activeTab: string
  setActiveTab: (tab: string) => void
  industry: string
  setIndustry: (industry: string) => void
  metrics: FinancialMetrics[]
  usingDemo: boolean
  tabs: Array<{ id: string; label: string; icon: React.ElementType }>
  isProcessing: boolean
  toasts: ToastMessage[]
  dismissToast: (id: string) => void
  activeProject?: SavedProject | null
  onOpenMethodology?: () => void
  onOpenProjects?: () => void
}

export function AppLayout({
  children,
  sidebarOpen,
  setSidebarOpen,
  activeTab,
  setActiveTab,
  industry,
  setIndustry,
  metrics,
  usingDemo,
  tabs,
  isProcessing,
  toasts,
  dismissToast,
  activeProject,
  onOpenMethodology,
  onOpenProjects,
}: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex" style={{ fontFamily: "'IBM Plex Sans', 'DM Sans', system-ui, sans-serif" }}>
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        industry={industry}
        setIndustry={setIndustry}
        metrics={metrics}
        usingDemo={usingDemo}
        tabs={tabs}
        isProcessing={isProcessing}
      />

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 bg-slate-950 border-b border-slate-800 z-30 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap size={18} className="text-indigo-600 dark:text-indigo-400" />
          <span className="font-bold text-slate-900 dark:text-white">FIE v3.1</span>
        </div>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-lg bg-slate-800 text-slate-400"
        >
          <Layers size={18} />
        </button>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="flex-1 overflow-auto pt-14 md:pt-0 pb-8">
        <div className="p-4 sm:p-6 max-w-7xl mx-auto">
          <Header
            sidebarOpen={sidebarOpen}
            setSidebarOpen={setSidebarOpen}
            activeTab={activeTab}
            tabs={tabs}
            industry={industry}
            metrics={metrics}
            activeProject={activeProject}
            onOpenMethodology={onOpenMethodology}
            onOpenProjects={onOpenProjects}
          />
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </div>
      </main>
      <OfflineBanner />
      <InstallPrompt />
      <div className="fixed bottom-4 right-4 z-40">
        <OnlineIndicator />
      </div>
    </div>
  )
}
