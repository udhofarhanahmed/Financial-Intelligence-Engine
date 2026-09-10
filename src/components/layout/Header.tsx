import React from 'react';
import { Layers, Shield, BookOpen, FolderOpen, Save } from 'lucide-react';
import { INDUSTRIES } from '../../constants/industries';
import { FinancialMetrics, SavedProject } from '../../types';

interface HeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  activeTab: string;
  tabs: Array<{ id: string; label: string }>;
  industry: string;
  metrics: FinancialMetrics[];
  activeProject?: SavedProject | null;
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
  activeProject,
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
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-black text-slate-100">
              {tabs.find((t) => t.id === activeTab)?.label}
            </h1>
            {activeProject && (
              <span className="text-[11px] font-medium text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                {activeProject.name}
              </span>
            )}
          </div>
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
            title="Manage saved projects and analyses"
          >
            <FolderOpen size={14} className="text-indigo-400" />
            <span>Projects</span>
            {activeProject && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>}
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
