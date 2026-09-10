import React, { useEffect, useRef } from 'react';
import { Zap, ChevronRight, Layers, Settings } from 'lucide-react';
import { INDUSTRIES } from '../../constants/industries';
import { FinancialMetrics } from '../../types';

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  industry: string;
  setIndustry: (industry: string) => void;
  metrics: FinancialMetrics[];
  usingDemo: boolean;
  tabs: Array<{ id: string; label: string; icon: React.ElementType }>;
  isProcessing?: boolean;
}

export function Sidebar({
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
}: SidebarProps) {
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!sidebarOpen) return;

      const buttons = navRef.current?.querySelectorAll('button');
      if (!buttons) return;

      const currentIndex = Array.from(buttons).findIndex((btn) => btn === document.activeElement);

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextIndex = (currentIndex + 1) % buttons.length;
        (buttons[nextIndex] as HTMLElement)?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prevIndex = (currentIndex - 1 + buttons.length) % buttons.length;
        (buttons[prevIndex] as HTMLElement)?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  const companies = [...new Set(metrics.map((m) => m.company))];
  const latestMetrics = companies.map((c) => {
    const rows = metrics.filter((m) => m.company === c);
    return rows[rows.length - 1];
  });

  const avgHealth =
    latestMetrics.reduce((s, m) => s + (m.healthScore || 0), 0) / (latestMetrics.length || 1);
  const highRiskCount = latestMetrics
    .flatMap((m) => m.riskFlags || [])
    .filter((f) => f.severity === 'HIGH').length;

  return (
    <aside
      className={`flex-shrink-0 bg-slate-950 border-r border-slate-800 flex flex-col transition-all duration-300 ease-in-out overflow-hidden z-40
        fixed md:relative top-0 bottom-0 left-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}
      style={{ width: sidebarOpen ? 256 : 64 }}
    >
      {/* Logo + Toggle */}
      <div className="p-3 border-b border-slate-800 flex items-center justify-between">
        {sidebarOpen ? (
          <>
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-indigo-600 dark:text-indigo-400" />
              <span className="font-bold text-slate-900 dark:text-white">FIE</span>
              <span className="text-xs text-slate-500">v3.1</span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-slate-500 hover:text-slate-300 transition-colors p-1 rounded hover:bg-slate-800"
              title="Collapse sidebar"
            >
              <ChevronRight size={16} />
            </button>
          </>
        ) : (
          <Zap size={16} className="text-indigo-600 dark:text-indigo-400 mx-auto" />
        )}
      </div>

      {/* Expand button when collapsed */}
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className="mx-auto mt-3 p-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
          title="Expand sidebar"
        >
          <Layers size={16} />
        </button>
      )}

      {/* Industry selector */}
      {sidebarOpen && (
        <div className="p-3 border-b border-slate-800">
          <label className="text-xs text-slate-500 uppercase tracking-wide block mb-1.5">Industry</label>
          <select
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded text-xs text-slate-200 px-2 py-1.5 outline-none"
          >
            {Object.entries(INDUSTRIES).map(([k, v]) => (
              <option key={k} value={k}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Nav */}
      <nav
        ref={navRef}
        className="flex-1 p-2 space-y-0.5 overflow-y-auto overflow-x-hidden"
        role="navigation"
        aria-label="Main navigation"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                if (window.innerWidth < 768) {
                  setSidebarOpen(false);
                }
              }}
              title={!sidebarOpen ? tab.label : undefined}
              className={`w-full flex items-center gap-2.5 rounded-lg text-sm transition-all ${
                sidebarOpen ? 'px-3 py-2' : 'px-0 py-2 justify-center'
              } ${
                isActive
                  ? 'bg-indigo-600/30 text-indigo-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Icon size={18} className="flex-shrink-0" />
              {sidebarOpen && <span className="truncate font-medium">{tab.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Bottom stats */}
      {sidebarOpen && (
        <div className="p-3 border-t border-slate-800 space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Avg Health</span>
            <span
              className={`font-mono font-bold ${
                avgHealth >= 70 ? 'text-emerald-400' : avgHealth >= 40 ? 'text-amber-400' : 'text-red-400'
              }`}
            >
              {Math.round(avgHealth)}/100
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Critical Flags</span>
            <span
              className={`font-mono font-bold ${
                highRiskCount > 0 ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {highRiskCount}
            </span>
          </div>
          {usingDemo && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded px-2 py-1 text-xs text-amber-400 mt-2">
              📊 Demo data — upload CSV to analyze real data
            </div>
          )}
          {isProcessing && (
            <div className="bg-indigo-500/10 border border-indigo-500/30 rounded px-2 py-1 text-xs text-indigo-400 mt-2 flex items-center gap-2">
              <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse" />
              Processing data...
            </div>
          )}
        </div>
      )}

      {/* Collapsed bottom stats */}
      {!sidebarOpen && (
        <div className="p-2 border-t border-slate-800 flex flex-col items-center gap-2">
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              avgHealth >= 70 ? 'bg-emerald-400' : avgHealth >= 40 ? 'bg-amber-400' : 'bg-red-400'
            }`}
            title={`Avg Health: ${Math.round(avgHealth)}/100`}
          />
          {highRiskCount > 0 && (
            <div
              className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"
              title={`${highRiskCount} critical flags`}
            />
          )}
        </div>
      )}
    </aside>
  );
}
