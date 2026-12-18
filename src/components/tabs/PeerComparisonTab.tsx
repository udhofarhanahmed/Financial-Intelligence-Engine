import React, { useState } from 'react';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line, Legend, Cell, ResponsiveContainer } from 'recharts';
import { CustomTooltip } from '../ui/CustomTooltip';
import { METRIC_DEFS } from '../../constants/metricDefs';
import { fmt } from '../../utils/formatting';
import { FinancialMetrics } from '../../types';
import { EmptyState } from '../ui/EmptyState';

interface PeerComparisonTabProps {
  metrics: FinancialMetrics[];
}

export function PeerComparisonTab({ metrics }: PeerComparisonTabProps) {
  const companies = [...new Set((metrics ?? []).map((m) => m.company))];
  const [selected, setSelected] = useState<string[] | null>(null);
  const [chartType, setChartType] = useState<'radar' | 'bar' | 'trend'>('radar');
  const [metricKey, setMetricKey] = useState('netMargin');
  const selectedCompanies = selected === null
    ? companies.slice(0, 3)
    : selected.filter((company) => companies.includes(company));
  if (!metrics || metrics.length === 0) {
    return (
      <EmptyState
        icon="inbox"
        title="No Comparison Data"
        description="Upload a CSV/Excel file with multiple companies or enable demo data in Settings to compare peers."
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

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  const latestBy = (company: string) => {
    const rows = metrics.filter((m) => m.company === company);
    return rows[rows.length - 1];
  };

  const RADAR_AXES = [
    { key: 'grossMargin', label: 'Gross Margin', max: 0.8 },
    { key: 'operatingMargin', label: 'Op. Margin', max: 0.4 },
    { key: 'roe', label: 'ROE', max: 0.4 },
    { key: 'currentRatio', label: 'Liquidity', max: 4 },
    { key: 'assetTurnover', label: 'Efficiency', max: 3 },
    { key: 'interestCoverage', label: 'Int. Coverage', max: 20 },
  ];

  const radarData = RADAR_AXES.map((axis) => {
    const point: Record<string, string | number> = { axis: axis.label };
    selectedCompanies.forEach((c, i) => {
      const m = latestBy(c);
      const v = m?.[axis.key as keyof FinancialMetrics] as number | undefined;
      point[c] = v != null ? Math.min(1, Math.max(0, v / axis.max)) * 100 : 0;
    });
    return point;
  });

  const barData = selectedCompanies.map((c) => {
    const m = latestBy(c);
    const v = m?.[metricKey as keyof FinancialMetrics] as number | undefined;
    const isPct = ['grossMargin', 'operatingMargin', 'netMargin', 'roe', 'roa'].includes(metricKey);
    return {
      company: c,
      value: v != null ? +((v) * (isPct ? 100 : 1)).toFixed(2) : 0,
    };
  });

  const trendData = [...new Set(metrics.map((m) => m.period))].sort().map((period) => {
    const point: Record<string, string | number | null> = { period };
    selectedCompanies.forEach((c) => {
      const m = metrics.find((r) => r.company === c && r.period === period);
      const v = m?.[metricKey as keyof FinancialMetrics] as number | undefined;
      const isPct = ['grossMargin', 'operatingMargin', 'netMargin', 'roe', 'roa'].includes(metricKey);
      point[c] = v != null ? +((v) * (isPct ? 100 : 1)).toFixed(2) : null;
    });
    return point;
  });

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap gap-3">
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-slate-400 self-center">Select Companies (up to 5):</span>
          {companies.map((c) => (
            <button
              key={c}
              onClick={() => setSelected((current) => {
                const currentSelection = current ?? companies.slice(0, 3);
                return currentSelection.includes(c)
                  ? currentSelection.filter((company) => company !== c)
                  : currentSelection.length < 5
                    ? [...currentSelection, c]
                    : currentSelection;
              })}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                selectedCompanies.includes(c) ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {['radar', 'bar', 'trend'].map((t) => (
            <button
              key={t}
              onClick={() => setChartType(t as 'radar' | 'bar' | 'trend')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${
                chartType === t ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        {chartType !== 'radar' && (
          <select
            value={metricKey}
            onChange={(e) => setMetricKey(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none"
          >
            {METRIC_DEFS.map((d) => (
              <option key={d.key} value={d.key}>
                {d.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Chart */}
      <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
        <ResponsiveContainer width="100%" height={window.innerWidth < 640 ? 200 : 320}>
          {chartType === 'radar' ? (
            <RadarChart data={radarData}>
              <PolarGrid stroke="var(--chart-grid, #334155)" />
              <PolarAngleAxis dataKey="axis" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} />
              {selectedCompanies.map((c, i) => (
                <Radar key={c} name={c} dataKey={c} stroke={COLORS[i]} fill={COLORS[i]} fillOpacity={0.15} />
              ))}
              <Legend />
            </RadarChart>
          ) : chartType === 'bar' ? (
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid, #334155)" />
              <XAxis dataKey="company" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <CustomTooltip />
              <Bar dataKey="value" name={METRIC_DEFS.find((d) => d.key === metricKey)?.label} radius={[4, 4, 0, 0]}>
                {barData.map((e, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid, #334155)" />
              <XAxis dataKey="period" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <CustomTooltip />
              <Legend />
              {selectedCompanies.map((c, i) => (
                <Line key={c} type="monotone" dataKey={c} stroke={COLORS[i]} strokeWidth={2} dot={{ fill: COLORS[i], r: 4 }} connectNulls />
              ))}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Rankings */}
      <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-700">
          <h3 className="text-sm font-semibold text-slate-300">Rankings (Latest Period)</h3>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-700">
              {['#', 'Entity', 'Health Score', 'Net Margin', 'ROE', 'D/E Ratio', 'Current Ratio'].map((h) => (
                <th key={h} className="px-4 py-2 text-left text-slate-400 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {selectedCompanies
              .map((c) => latestBy(c))
              .filter(Boolean)
              .sort((a, b) => (b?.healthScore || 0) - (a?.healthScore || 0))
              .map((m, i) => (
                <tr key={m?.company} className="border-b border-slate-700/50">
                  <td className="px-4 py-2 font-bold text-slate-500">#{i + 1}</td>
                  <td className="px-4 py-2 font-semibold text-slate-200">{m?.company}</td>
                  <td className="px-4 py-2 font-mono text-indigo-400">{Math.round(m?.healthScore || 0)}/100</td>
                  <td className="px-4 py-2 font-mono">{fmt.pct(m?.netMargin || null)}</td>
                  <td className="px-4 py-2 font-mono">{fmt.pct(m?.roe || null)}</td>
                  <td className="px-4 py-2 font-mono">{fmt.ratio(m?.debtToEquity || null)}</td>
                  <td className="px-4 py-2 font-mono">{fmt.ratio(m?.currentRatio || null)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
