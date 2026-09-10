import React from 'react'
import { StatCard } from '../ui/StatCard'
import { HealthGauge } from '../ui/HealthGauge'
import { CustomTooltip } from '../ui/CustomTooltip'
import { Badge } from '../ui/Badge'
import { Skeleton, CardSkeleton, TableSkeleton } from '../ui/Skeleton'
import { EmptyState } from '../ui/EmptyState'
import { fmt } from '../../utils/formatting'
import { FinancialMetrics } from '../../types'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Cell } from 'recharts'

interface DashboardTabProps {
  metrics: FinancialMetrics[]
  industry: string
  isLoading?: boolean
}

export function DashboardTab({ metrics, industry, isLoading = false }: DashboardTabProps) {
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
    )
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
            const event = new CustomEvent('navigate', { detail: { tab: 'doctor' } })
            window.dispatchEvent(event)
          },
        }}
      />
    )
  }

  const companies = [...new Set(metrics.map((m) => m.company))]
  const latestMetrics = companies.map((c) => {
    const rows = metrics.filter((m) => m.company === c)
    return rows[rows.length - 1]
  })

  const avgHealth = latestMetrics.reduce((s, m) => s + (m.healthScore || 0), 0) / (latestMetrics.length || 1)
  const highRisk = latestMetrics.filter((m) => m.riskFlags?.some((f) => f.severity === 'HIGH')).length
  const totalRevenue = latestMetrics.reduce((s, m) => s + (m.revenue || 0), 0)
  const totalAssets = latestMetrics.reduce((s, m) => s + (m.totalAssets || 0), 0)

  const healthByCompany = latestMetrics.map((m) => ({
    company: m.company.length > 10 ? m.company.slice(0, 10) + '…' : m.company,
    score: Math.round(m.healthScore || 0),
    fill: (m.healthScore || 0) >= 70 ? '#10b981' : (m.healthScore || 0) >= 40 ? '#f59e0b' : '#ef4444',
  }))

  const allFlags = latestMetrics
    .flatMap((m) => (m.riskFlags || []).filter((f) => f.severity !== 'STRENGTH').map((f) => ({ ...f, company: m.company })))
    .sort((a, b) => (a.severity === 'HIGH' ? -1 : b.severity === 'HIGH' ? 1 : 0))

  // Category breakdown
  const categoryCounts = {
    Liquidity: latestMetrics.flatMap((m) => m.riskFlags || []).filter((f) => f.category === 'Liquidity' && f.severity === 'HIGH').length,
    Profitability: latestMetrics.flatMap((m) => m.riskFlags || []).filter((f) => f.category === 'Profitability' && f.severity === 'HIGH').length,
    Solvency: latestMetrics.flatMap((m) => m.riskFlags || []).filter((f) => f.category === 'Solvency' && f.severity === 'HIGH').length,
    Efficiency: latestMetrics.flatMap((m) => m.riskFlags || []).filter((f) => f.category === 'Efficiency' && f.severity === 'HIGH').length,
  }

  const categoryData = Object.entries(categoryCounts).map(([cat, count]) => ({
    category: cat,
    count,
    fill: count > 0 ? '#ef4444' : '#10b981',
  }))

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Avg Health Score" value={`${avgHealth.toFixed(0)}/100`} color={avgHealth >= 70 ? 'emerald' : avgHealth >= 40 ? 'amber' : 'red'} />
        <StatCard label="Companies Analyzed" value={companies.length} sub={`${latestMetrics.filter((m) => m.healthScore >= 70).length} healthy`} color="sky" />
        <StatCard label="High Risk Entities" value={highRisk} sub="Need attention" color={highRisk > 0 ? 'red' : 'emerald'} />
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
                {latestMetrics.filter((m) => m.healthScore >= 70).length}
              </div>
              <div className="text-xs text-slate-500">Healthy</div>
            </div>
            <div>
              <div className="text-amber-400 text-lg font-bold font-mono">
                {latestMetrics.filter((m) => m.healthScore >= 40 && m.healthScore < 70).length}
              </div>
              <div className="text-xs text-slate-500">Caution</div>
            </div>
            <div>
              <div className="text-red-400 text-lg font-bold font-mono">
                {latestMetrics.filter((m) => m.healthScore < 40).length}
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
                {f.company}: {f.label} <span className="font-mono text-slate-400">({fmt.auto(f.value, f.key)})</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Entity Table */}
      <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-700">
          <h3 className="text-sm font-semibold text-slate-300">Entity Overview</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-700">
                {['Entity', 'Period', 'Health', 'Revenue', 'Net Margin', 'ROE', 'D/E Ratio', 'Current Ratio', 'Altman Z', 'Risk Level'].map((h) => (
                  <th key={h} className="px-4 py-2 text-left text-slate-400 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {latestMetrics.map((m, i) => {
                const riskLevel = m.healthScore >= 70 ? 'HEALTHY' : m.healthScore >= 40 ? 'CAUTION' : 'AT RISK'
                const riskColor = m.healthScore >= 70 ? 'text-emerald-400' : m.healthScore >= 40 ? 'text-amber-400' : 'text-red-400'

                return (
                  <tr key={i} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                    <td className="px-4 py-2 font-medium text-slate-200">{m.company}</td>
                    <td className="px-4 py-2 font-mono text-slate-400">{m.period}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-700 rounded-full h-1.5">
                          <div
                            className="h-1.5 rounded-full"
                            style={{
                              width: `${m.healthScore}%`,
                              background: m.healthScore >= 70 ? '#10b981' : m.healthScore >= 40 ? '#f59e0b' : '#ef4444',
                            }}
                          />
                        </div>
                        <span className="font-mono">{Math.round(m.healthScore)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2 font-mono text-slate-300">{fmt.money(m.revenue)}</td>
                    <td className="px-4 py-2 font-mono">{fmt.pct(m.netMargin)}</td>
                    <td className="px-4 py-2 font-mono">{fmt.pct(m.roe)}</td>
                    <td className="px-4 py-2 font-mono">{fmt.ratio(m.debtToEquity)}</td>
                    <td className="px-4 py-2 font-mono">{fmt.ratio(m.currentRatio)}</td>
                    <td className="px-4 py-2 font-mono">{fmt.ratio(m.altmanZ)}</td>
                    <td className={`px-4 py-2 font-bold tracking-wide ${riskColor}`}>{riskLevel}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
