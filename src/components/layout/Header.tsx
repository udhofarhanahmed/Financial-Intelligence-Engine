import React from 'react';
import { Layers, Shield, BookOpen, FolderOpen } from 'lucide-react';
import { INDUSTRIES } from '../../constants/industries';
import { FinancialMetrics } from '../../types';

interface HeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  activeTab: string;
  tabs: Array<{ id: string; label: string }>;
  industry: string;
  metrics: FinancialMetrics[];
  onOpenMethodology?: () => void;
  onOpenProjects?: () => void;
}

export function Header({
  sidebarOpen,
  setSidebarOpen,
  activeTab,
  tabs,
  industry,
  metrics,
  onOpenMethodology,
  onOpenProjects,
}: HeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {!sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="hidden md:block p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors border border-slate-700"
            title="Expand sidebar"
          >
            <Layers size={16} />
          </button>
        )}
        <div>
          <h1 className="text-xl font-black text-slate-100">
            {tabs.find((t) => t.id === activeTab)?.label}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Financial Intelligence Engine · {INDUSTRIES[industry]?.name || 'Standard'} Thresholds · {metrics.length} data points
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {onOpenProjects && (
          <button
            onClick={onOpenProjects}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors"
            title="Manage saved projects"
          >
            <FolderOpen size={14} className="text-indigo-400" />
            <span>Projects</span>
          </button>
        )}

        {onOpenMethodology && (
          <button
            onClick={onOpenMethodology}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors"
            title="View financial formulas and audit methodology"
          >
            <BookOpen size={14} className="text-emerald-400" />
            <span>Methodology</span>
          </button>
        )}

        <div className="hidden sm:flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-1.5">
          <Shield size={12} className="text-emerald-400" />
          <span className="text-xs text-emerald-400 font-medium">100% Local · Sandbox</span>
        </div>
      </div>
    </div>
  );
}
