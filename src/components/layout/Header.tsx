import React from 'react';
import { Layers, Shield } from 'lucide-react';
import { INDUSTRIES } from '../../constants/industries';
import { FinancialMetrics } from '../../types';

interface HeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  activeTab: string;
  tabs: Array<{ id: string; label: string }>;
  industry: string;
  metrics: FinancialMetrics[];
}

export function Header({ sidebarOpen, setSidebarOpen, activeTab, tabs, industry, metrics }: HeaderProps) {
  return (
    <div className="mb-6 flex items-center justify-between">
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
          <h1 className="text-xl font-black text-slate-100">{tabs.find((t) => t.id === activeTab)?.label}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Financial Intelligence Engine · {INDUSTRIES[industry].name} Thresholds · {metrics.length} data points
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-1.5">
          <Shield size={12} className="text-emerald-400" />
          <span className="text-xs text-emerald-400 font-medium">100% Local · No Internet</span>
        </div>
      </div>
    </div>
  );
}
