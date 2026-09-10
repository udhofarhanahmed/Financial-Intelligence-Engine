import React, { useState } from 'react';
import { StatCard } from '../ui/StatCard';
import { HealthGauge } from '../ui/HealthGauge';
import { CustomTooltip } from '../ui/CustomTooltip';
import { Badge } from '../ui/Badge';
import { CardSkeleton, TableSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { ProvenanceModal } from '../ui/ProvenanceModal';
import { AltmanInspectorModal } from '../ui/AltmanInspectorModal';
import { fmt } from '../../utils/formatting';
import { FinancialMetrics, CalculationAudit } from '../../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Cell } from 'recharts';
import { Scale, CheckCircle2, AlertTriangle, HelpCircle, ShieldAlert } from 'lucide-react';

interface DashboardTabProps {
  metrics: FinancialMetrics[];
  industry: string;
  isLoading?: boolean;
}

export function DashboardTab({ metrics, industry, isLoading = false }: DashboardTabProps) {
  const [selectedAudit, setSelectedAudit] = useState<CalculationAudit | null>(null);
  const [selectedAltman, setSelectedAltman] = useState<{
    altman: any;
    company: string;
    period: number;
  } | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <TableSkeleton rows={5} columns={10} />
      </div>
    );
  }

  if (!metrics || metrics.length === 0) {
    return (
      <EmptyState
        icon="inbox"
        title="No Data Available"
        description="Upload a CSV file in the Data Doctor tab to begin analyzing your financial data."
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

  const companies = [...new Set(metrics.map((m) => m.company))];
  const latestMetrics = companies.map((c) => {
    const rows = metrics.filter((m) => m.company === c);
    return rows[rows.length - 1];
  });

  const avgHealth =
    latestMetrics.reduce((s, m) => s + (m.healthScore || 0), 0) / (latestMetrics.length || 1);
  const highRisk = latestMetrics.filter((m) =>
    m.riskFlags?.some((f) => f.severity === 'HIGH')
  ).length;
  const totalRevenue = latestMetrics.reduce((s, m) => s + (m.revenue || 0), 0);

  // Accounting Validation aggregation
  const accountingIssues = latestMetrics.filter(
    (m) => m.accountingValidation && m.accountingValidation.balanceSheetBalanced === false
  );

  const healthByCompany = latestMetrics.map((m) => ({
    company: m.company.length > 10 ? m.company.slice(0, 10) + '…' : m.company,
    score: Math.round(m.healthScore || 0),
    fill:
      (m.healthScore || 0) >= 70
        ? '#10b981'
        : (m.healthScore || 0) >= 40
        ? '#f59e0b'
        : '#ef4444',
  }));

  const allFlags = latestMetrics
    .flatMap((m) =>
      (m.riskFlags || [])
        .filter((f) => f.severity !== 'STRENGTH')
        .map((f) => ({ ...f, company: m.company }))
    )
    .sort((a, b) => (a.severity === 'HIGH' ? -1 : b.severity === 'HIGH' ? 1 : 0));

  // Category breakdown
  const categoryCounts = {
    Liquidity: latestMetrics
      .flatMap((m) => m.riskFlags || [])
      .filter((f) => f.category === 'Liquidity' && f.severity === 'HIGH').length,
    Profitability: latestMetrics
      .flatMap((m) => m.riskFlags || [])
      .filter((f) => f.category === 'Profitability' && f.severity === 'HIGH').length,
    Solvency: latestMetrics
      .flatMap((m) => m.riskFlags || [])
      .filter((f) => f.category === 'Solvency' && f.severity === 'HIGH').length,
    Efficiency: latestMetrics
      .flatMap((m) => m.riskFlags || [])
      .filter((f) => f.category === 'Efficiency' && f.severity === 'HIGH').length,
  };

  const categoryData = Object.entries(categoryCounts).map(([cat, count]) => ({
    category: cat,
    count,
    fill: count > 0 ? '#ef4444' : '#10b981',
  }));

  const handleInspectAudit = (m: FinancialMetrics, key: string) => {
    if (m.auditTrail && m.auditTrail[key]) {
      setSelectedAudit(m.auditTrail[key]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Accounting Integrity Banner */}
      {accountingIssues.length > 0 ? (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3.5 flex items-center justify-between text-xs text-red-300 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={18} className="text-red-400 shrink-0" />
            <div>
              <span className="font-semibold text-red-200">Balance Sheet Discrepancy Detected: </span>
              <span>
                {accountingIssues.map((m) => `${m.company} (Period ${m.period})`).join(', ')} failed double-entry identity (Assets ≠ Liabilities + Equity).
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              const event = new CustomEvent('navigate', { detail: { tab: 'doctor' } });
              window.dispatchEvent(event);
            }}
            className="px-2.5 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded text-[11px] font-semibold transition-colors"
          >
            Inspect in Data Doctor
          </button>
        </div>
      ) : (
        <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl px-4 py-2 flex items-center justify-between text-xs text-emerald-400">
          <div className="flex items-center gap-2">
            <Scale size={15} />
            <span className="font-medium">Double-Entry Accounting Verified: Assets = Liabilities + Equity across active records.</span>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">FIE v4.0 Provenance Engine</span>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Avg Health Score"
          value={`${avgHealth.toFixed(0)}/100`}
          color={avgHealth >= 70 ? 'emerald' : avgHealth >= 40 ? 'amber' : 'red'}
        />
        <StatCard
          label="Companies Analyzed"
          value={companies.length}
          sub={`${latestMetrics.filter((m) => (m.healthScore || 0) >= 70).length} healthy`}
          color="sky"
        />
        <StatCard
          label="High Risk Entities"
          value={highRisk}
          sub="Requires immediate review"
          color={highRisk > 0 ? 'red' : 'emerald'}
        />
        <StatCard label="Total Portfolio Revenue" value={fmt.money(totalRevenue)} color="indigo" />
      </div>

      {/* Charts & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gauge */}
        <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 flex flex-col items-center gap-4">
          <h3 className="text-sm font-semibold text-slate-300 self-start">Portfolio Health</h3>
          <HealthGauge score={Math.round(avgHealth)} />
          <div className="w-full flex justify-around text-center">
            <div>
              <div className="text-emerald-400 text-lg font-bold font-mono">
                {latestMetrics.filter((m) => (m.healthScore || 0) >= 70).length}
              </div>
              <div className="text-xs text-slate-500">Healthy</div>
            </div>
            <div>
              <div className="text-amber-400 text-lg font-bold font-mono">
                {
                  latestMetrics.filter(
                    (m) => (m.healthScore || 0) >= 40 && (m.healthScore || 0) < 70
                  ).length
                }
              </div>
              <div className="text-xs text-slate-500">Caution</div>
            </div>
            <div>
              <div className="text-red-400 text-lg font-bold font-mono">
                {latestMetrics.filter((m) => (m.healthScore || 0) < 40).length}
              </div>
              <div className="text-xs text-slate-500">At Risk</div>
            </div>
          </div>
        </div>

        {/* Health Chart */}
        <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-3">Health Scores by Entity</h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={healthByCompany} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="company" tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid, #334155)" />
              <CustomTooltip />
              <Bar dataKey="score" name="Health Score" radius={[4, 4, 0, 0]}>
                {healthByCompany.map((e, i) => (
                  <Cell key={i} fill={e.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Risk by Category */}
        <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-3">Critical Risks by Category</h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={categoryData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="category" tick={{ fill: '#94a3b8', fontSize: 9 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid, #334155)" />
              <CustomTooltip />
              <Bar dataKey="count" name="Critical Flags" radius={[4, 4, 0, 0]}>
                {categoryData.map((e, i) => (
                  <Cell key={i} fill={e.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Alert Feed */}
      <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-3">🚨 Alert Feed</h3>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {allFlags.length === 0 && <p className="text-slate-500 text-sm">No active alerts</p>}
          {allFlags.slice(0, 8).map((f, i) => (
            <div key={i} className="flex items-start gap-2 text-xs">
              <Badge severity={f.severity} />
              <span className="text-slate-300 flex-1">
                {f.company}: {f.label}{' '}
                <span className="font-mono text-slate-400">({fmt.auto(f.value, f.key)})</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Entity Table with click-to-inspect provenance */}
      <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Entity Overview & Provenance</h3>
            <p className="text-[11px] text-slate-400">
              Click any value or ratio to inspect its calculation inputs, mathematical formula, and audit provenance.
            </p>
          </div>
          <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
            <HelpCircle size={11} /> Click cell for provenance
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-700">
                {[
                  'Entity',
                  'Period',
                  'Health Score',
                  'Revenue',
                  'Net Margin',
                  'ROE',
                  'D/E Ratio',
                  'Current Ratio',
                  'Altman Z-Score',
                  'Solvency Zone',
                ].map((h) => (
                  <th key={h} className="px-4 py-2 text-left text-slate-400 font-medium whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {latestMetrics.map((m, i) => {
                const zZone = m.altmanDetails?.zone;
                const zoneColor =
                  zZone === 'SAFE'
                    ? 'text-emerald-400'
                    : zZone === 'GREY'
                    ? 'text-amber-400'
                    : 'text-red-400';

                return (
                  <tr key={i} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                    <td className="px-4 py-2 font-medium text-slate-200">{m.company}</td>
                    <td className="px-4 py-2 font-mono text-slate-400">{m.period}</td>
                    
                    {/* Health Score */}
                    <td
                      className="px-4 py-2 cursor-pointer hover:bg-slate-700/40"
                      onClick={() => handleInspectAudit(m, 'healthScore')}
                      title="Click to view Health Score methodology"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-700 rounded-full h-1.5">
                          <div
                            className="h-1.5 rounded-full"
                            style={{
                              width: `${m.healthScore || 0}%`,
                              background:
                                (m.healthScore || 0) >= 70
                                  ? '#10b981'
                                  : (m.healthScore || 0) >= 40
                                  ? '#f59e0b'
                                  : '#ef4444',
                            }}
                          />
                        </div>
                        <span className="font-mono">{m.healthScore != null ? Math.round(m.healthScore) : 'N/A'}</span>
                      </div>
                    </td>

                    {/* Revenue */}
                    <td
                      className="px-4 py-2 font-mono text-slate-300 cursor-pointer hover:text-indigo-300 hover:bg-slate-700/40"
                      onClick={() => handleInspectAudit(m, 'revenue')}
                      title="Click to inspect Revenue provenance"
                    >
                      {fmt.money(m.revenue)}
                    </td>

                    {/* Net Margin */}
                    <td
                      className="px-4 py-2 font-mono cursor-pointer hover:text-indigo-300 hover:bg-slate-700/40"
                      onClick={() => handleInspectAudit(m, 'netMargin')}
                      title="Click to inspect Net Margin provenance"
                    >
                      {fmt.pct(m.netMargin)}
                    </td>

                    {/* ROE */}
                    <td
                      className="px-4 py-2 font-mono cursor-pointer hover:text-indigo-300 hover:bg-slate-700/40"
                      onClick={() => handleInspectAudit(m, 'roe')}
                      title="Click to inspect ROE provenance"
                    >
                      {fmt.pct(m.roe)}
                    </td>

                    {/* D/E */}
                    <td
                      className="px-4 py-2 font-mono cursor-pointer hover:text-indigo-300 hover:bg-slate-700/40"
                      onClick={() => handleInspectAudit(m, 'debtToEquity')}
                      title="Click to inspect Debt-to-Equity provenance"
                    >
                      {fmt.ratio(m.debtToEquity)}
                    </td>

                    {/* Current Ratio */}
                    <td
                      className="px-4 py-2 font-mono cursor-pointer hover:text-indigo-300 hover:bg-slate-700/40"
                      onClick={() => handleInspectAudit(m, 'currentRatio')}
                      title="Click to inspect Current Ratio provenance"
                    >
                      {fmt.ratio(m.currentRatio)}
                    </td>

                    {/* Altman Z with deep dive click */}
                    <td
                      className="px-4 py-2 font-mono cursor-pointer hover:text-indigo-300 hover:bg-slate-700/40"
                      onClick={() =>
                        setSelectedAltman({
                          altman: m.altmanDetails,
                          company: m.company,
                          period: m.period,
                        })
                      }
                      title="Click to inspect Altman Z model and factor weights"
                    >
                      <span className="underline decoration-slate-600 underline-offset-2">
                        {fmt.ratio(m.altmanZ)}
                      </span>
                    </td>

                    {/* Solvency Zone */}
                    <td
                      className={`px-4 py-2 font-bold tracking-wide cursor-pointer ${zoneColor}`}
                      onClick={() =>
                        setSelectedAltman({
                          altman: m.altmanDetails,
                          company: m.company,
                          period: m.period,
                        })
                      }
                    >
                      {m.altmanDetails?.zoneLabel || 'UNAVAILABLE'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Provenance Modal */}
      <ProvenanceModal
        audit={selectedAudit}
        isOpen={Boolean(selectedAudit)}
        onClose={() => setSelectedAudit(null)}
      />

      {/* Altman Inspector Modal */}
      <AltmanInspectorModal
        altman={selectedAltman?.altman}
        companyName={selectedAltman?.company || ''}
        period={selectedAltman?.period || 0}
        isOpen={Boolean(selectedAltman)}
        onClose={() => setSelectedAltman(null)}
      />
    </div>
  );
}
