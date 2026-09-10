import React, { useState } from 'react';
import { Activity, X, ChevronRight } from 'lucide-react';
import { StatCard } from '../ui/StatCard';
import { Badge } from '../ui/Badge';
import { METRIC_DEFS } from '../../constants/metricDefs';
import { fmt } from '../../utils/formatting';
import { FinancialMetrics, RiskFlag } from '../../types';
import { EmptyState } from '../ui/EmptyState';

interface RiskInsightsTabProps {
  metrics: FinancialMetrics[];
}

export function RiskInsightsTab({ metrics }: RiskInsightsTabProps) {
  if (!metrics || metrics.length === 0) {
    return (
      <EmptyState
        icon="inbox"
        title="No Risk Insights Available"
        description="Upload a CSV/Excel file in the Data Doctor tab or enable demo data in Settings to view risk flags and insights."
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

  const [selected, setSelected] = useState<RiskFlag & { company: string; period: number } | null>(null);

  const companies = [...new Set(metrics.map((m) => m.company))];
  const latestFlags = companies.flatMap((c) => {
    const rows = metrics.filter((m) => m.company === c);
    const latest = rows[rows.length - 1];
    return (latest?.riskFlags || []).map((f) => ({ ...f, company: c, period: latest.period }));
  });

  const categories = ['Liquidity', 'Profitability', 'Solvency', 'Efficiency', 'Bankruptcy Risk'];
  const high = latestFlags.filter((f) => f.severity === 'HIGH');
  const medium = latestFlags.filter((f) => f.severity === 'MEDIUM');
  const strengths = latestFlags.filter((f) => f.severity === 'STRENGTH');

  const RECOMMENDATIONS: Record<string, string[]> = {
    currentRatio: ['Improve working capital management', 'Negotiate extended supplier payment terms', 'Reduce inventory levels', 'Accelerate receivables collection'],
    quickRatio: ['Liquidate excess inventory', 'Improve cash conversion cycle', 'Secure revolving credit facility'],
    debtToEquity: ['Reduce debt through cash generation', 'Consider equity financing', 'Refinance short-term to long-term debt'],
    netMargin: ['Review pricing strategy', 'Identify cost reduction opportunities', 'Improve operational efficiency'],
    roe: ['Optimize capital allocation', 'Review dividend policy', 'Improve asset utilization'],
    altmanZ: ['Engage with financial advisors immediately', 'Explore debt restructuring options', 'Improve cash generation urgently', 'Consider asset sales'],
    interestCoverage: ['Reduce total debt load', 'Improve EBIT through cost cuts or revenue growth', 'Renegotiate interest rates'],
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Critical Risks" value={high.length} color={high.length > 0 ? 'red' : 'emerald'} />
        <StatCard label="Warnings" value={medium.length} color={medium.length > 0 ? 'amber' : 'emerald'} />
        <StatCard label="Strengths" value={strengths.length} color="emerald" />
      </div>

      {/* Categories */}
      {categories.map((cat) => {
        const catFlags = latestFlags.filter((f) => f.category === cat);
        if (!catFlags.length) return null;

        return (
          <div key={cat} className="bg-slate-800/60 border border-slate-700/50 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-700 flex items-center gap-2">
              <Activity size={14} className="text-indigo-400" />
              <h3 className="text-sm font-semibold text-slate-200">{cat}</h3>
              <span className="text-xs text-slate-500 ml-auto">{catFlags.length} flags</span>
            </div>
            <div className="divide-y divide-slate-700/50">
              {catFlags.map((f, i) => (
                <div
                  key={i}
                  className="px-5 py-3 hover:bg-slate-700/20 cursor-pointer flex items-start gap-3"
                  onClick={() => setSelected(f)}
                >
                  <div
                    className={`w-1 self-stretch rounded-full flex-shrink-0 ${
                      f.severity === 'HIGH' ? 'bg-red-500' : f.severity === 'MEDIUM' ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-slate-200">{f.label}</span>
                      <Badge severity={f.severity} />
                      <span className="text-xs text-slate-500">
                        {f.company} · {f.period}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400 font-mono">
                      Value: {fmt.auto(f.value, f.key)} &nbsp;| &nbsp; Threshold: {fmt.auto(f.threshold, f.key)}
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-slate-600 mt-0.5" />
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setSelected(null)}>
          <div className="bg-slate-800 border border-slate-600 rounded-2xl max-w-lg w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-100">{selected.label}</h3>
                <p className="text-sm text-slate-400">
                  {selected.company} · {selected.category}
                </p>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-500 hover:text-slate-300">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-900 rounded-xl p-4">
                <div className="text-xs text-slate-500 uppercase tracking-wide mb-2">📊 The Math</div>
                {METRIC_DEFS.find((d) => d.key === selected.key) && (
                  <div className="text-sm font-mono text-slate-300 mb-2">
                    {METRIC_DEFS.find((d) => d.key === selected.key)?.formula}
                  </div>
                )}
                <div className="flex gap-4 mt-2">
                  <div>
                    <div
                      className="text-2xl font-black font-mono"
                      style={{ color: selected.severity === 'HIGH' ? '#ef4444' : selected.severity === 'MEDIUM' ? '#f59e0b' : '#10b981' }}
                    >
                      {fmt.auto(selected.value, selected.key)}
                    </div>
                    <div className="text-xs text-slate-500">Actual</div>
                  </div>
                  <div className="flex items-center text-slate-600">vs</div>
                  <div>
                    <div className="text-2xl font-black font-mono text-slate-400">{fmt.auto(selected.threshold, selected.key)}</div>
                    <div className="text-xs text-slate-500">Threshold</div>
                  </div>
                </div>
              </div>

              <div>
                <Badge severity={selected.severity} />
                <span className="ml-2 text-sm text-slate-300">
                  {selected.severity === 'HIGH'
                    ? 'Critical risk — immediate attention required'
                    : selected.severity === 'MEDIUM'
                    ? 'Moderate concern — monitor closely'
                    : 'Performing well above threshold'}
                </span>
              </div>

              {RECOMMENDATIONS[selected.key] && (
                <div>
                  <div className="text-xs text-slate-500 uppercase tracking-wide mb-2">✅ Recommended Actions</div>
                  <ul className="space-y-1">
                    {RECOMMENDATIONS[selected.key].map((r, i) => (
                      <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                        <span className="text-indigo-400 mt-0.5">•</span>
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
