import React, { useState } from 'react';
import { Search, Info } from 'lucide-react';
import { METRIC_DEFS } from '../../constants/metricDefs';
import { INDUSTRIES } from '../../constants/industries';
import { fmt } from '../../utils/formatting';
import { FinancialMetrics } from '../../types';
import { EmptyState } from '../ui/EmptyState';

interface MetricsExplorerTabProps {
  metrics: FinancialMetrics[];
}

export function MetricsExplorerTab({ metrics }: MetricsExplorerTabProps) {
  if (!metrics || metrics.length === 0) {
    return (
      <EmptyState
        icon="inbox"
        title="No Data Available"
        description="Upload a CSV/Excel file in the Data Doctor tab or enable demo data in Settings to explore financial metrics."
        action={{
          label: 'Go to Data Doctor',
          onClick: () => {
            const event = new CustomEvent('navigate', { detail: { tab: 'doctor' } });
            window.dispatchEvent(event);
          },
        }}
      />
    );
  }

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [companyFilter, setCompanyFilter] = useState('All');
  const [tooltip, setTooltip] = useState<{ def: typeof METRIC_DEFS[0]; x: number; y: number } | null>(null);

  const companies = ['All', ...new Set(metrics.map((m) => m.company))];
  const cats = ['All', 'Liquidity', 'Profitability', 'Leverage', 'Efficiency', 'Growth', 'Advanced'];

  const filtered = metrics.filter((m) => companyFilter === 'All' || m.company === companyFilter);

  const visibleMetrics = METRIC_DEFS.filter(
    (d) => (catFilter === 'All' || d.cat === catFilter) && (search === '' || d.label.toLowerCase().includes(search.toLowerCase()))
  );

  const cellColor = (m: FinancialMetrics, key: string) => {
    const thresholds = INDUSTRIES.default.thresholds;
    if (!thresholds[key as keyof typeof thresholds]) return 'text-slate-300';

    const v = m[key as keyof FinancialMetrics] as number | null;
    if (v == null) return 'text-slate-600';

    const [danger, good] = thresholds[key as keyof typeof thresholds];
    const lowBetter = ['debtToEquity', 'debtToAssets'].includes(key);

    if (lowBetter) {
      if (v <= good) return 'text-emerald-400';
      if (v >= danger) return 'text-red-400';
      return 'text-amber-400';
    } else {
      if (v >= good) return 'text-emerald-400';
      if (v <= danger) return 'text-red-400';
      return 'text-amber-400';
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search metrics…"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none"
        >
          {cats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none"
        >
          {companies.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="px-4 py-3 text-left text-slate-400 font-medium sticky left-0 bg-slate-800">Metric</th>
                <th className="px-4 py-3 text-left text-slate-400 font-medium">Category</th>
                {filtered.map((m, i) => (
                  <th key={i} className="px-4 py-3 text-left text-slate-400 font-medium whitespace-nowrap">
                    {m.company} <br /> <span className="text-slate-600 font-normal">{m.period}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleMetrics.map((def, ri) => (
                <tr key={ri} className="border-b border-slate-700/40 hover:bg-slate-700/20 group">
                  <td className="px-4 py-2 font-medium text-slate-200 sticky left-0 bg-slate-800/80 group-hover:bg-slate-700/50">
                    <div className="flex items-center gap-1.5">
                      {def.label}
                      <button
                        onMouseEnter={(e) => setTooltip({ def, x: e.clientX, y: e.clientY })}
                        onMouseLeave={() => setTooltip(null)}
                        className="text-slate-600 hover:text-slate-400"
                      >
                        <Info size={11} />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-2 text-slate-500">{def.cat}</td>
                  {filtered.map((m, ci) => (
                    <td key={ci} className={`px-4 py-2 font-mono ${cellColor(m, def.key)}`}>
                      {fmt.auto(m[def.key as keyof FinancialMetrics] as number | null, def.key)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 bg-slate-700 border border-slate-600 rounded-lg p-3 text-xs max-w-xs pointer-events-none"
          style={{ left: tooltip.x + 12, top: tooltip.y - 20 }}
        >
          <div className="font-bold text-slate-200 mb-1">{tooltip.def.label}</div>
          <div className="text-slate-400 font-mono">{tooltip.def.formula}</div>
        </div>
      )}
    </div>
  );
}
