import React, { useState, useMemo } from 'react';
import { SlidersHorizontal, RefreshCcw, TrendingUp, TrendingDown } from 'lucide-react';
import { StatCard } from '../ui/StatCard';
import { HealthGauge } from '../ui/HealthGauge';
import { calculateMetrics, calculateHealthScore, analyzeRisks } from '../../utils/financial';
import { fmt } from '../../utils/formatting';
import { FinancialMetrics, RawDataRow, MappedDataRow, ColumnMapping, IndustryThresholds } from '../../types';
import { INDUSTRIES } from '../../constants/industries';
import { EmptyState } from '../ui/EmptyState';

interface ScenarioSandboxTabProps {
  rawData: RawDataRow[];
  mapping: ColumnMapping;
  industry: string;
}

export function ScenarioSandboxTab({ rawData, mapping, industry }: ScenarioSandboxTabProps) {
  if (!rawData || rawData.length === 0) {
    return (
      <EmptyState
        icon="inbox"
        title="No Data for Scenarios"
        description="Upload a CSV/Excel file in the Data Doctor tab or enable demo data in Settings to run scenario models."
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

  const companies = [...new Set(rawData.map((r) => String(r[mapping.company || ''] || '')))].filter(Boolean);
  const [selectedCompany, setSelectedCompany] = useState(companies[0] || '');

  const [adjustments, setAdjustments] = useState({
    revenue: 0,
    cogs: 0,
    operatingExpenses: 0,
    totalAssets: 0,
    totalLiabilities: 0,
  });

  const baseRow = useMemo(() => {
    if (!selectedCompany) return null;
    const rows = rawData.filter((r) => String(r[mapping.company || '']) === selectedCompany);
    // Get latest period
    return rows.sort((a, b) => {
      const pA = Number(a[mapping.period || '']) || 0;
      const pB = Number(b[mapping.period || '']) || 0;
      return pB - pA;
    })[0];
  }, [rawData, mapping, selectedCompany]);

  const baseMetrics = useMemo(() => {
    if (!baseRow) return null;
    const m = calculateMetrics(baseRow as MappedDataRow, null);
    const flags = analyzeRisks(m, industry);
    
    const requiredFields = ['revenue', 'totalAssets', 'netIncome', 'shareholdersEquity'];
    const mappedCount = requiredFields.filter(f => baseRow[f as keyof MappedDataRow] !== undefined && baseRow[f as keyof MappedDataRow] !== null && baseRow[f as keyof MappedDataRow] !== '').length;
    
    const score = calculateHealthScore(flags, mappedCount >= 3);
    return { ...m, riskFlags: flags, healthScore: score };
  }, [baseRow, industry]);

  const scenarioMetrics = useMemo(() => {
    if (!baseRow || !baseMetrics) return null;

    // Apply adjustments to raw values
    const rev = Number(baseRow[mapping.revenue || 'revenue'] || 0) * (1 + adjustments.revenue / 100);
    const cogs = Number(baseRow[mapping.cogs || 'cogs'] || 0) * (1 + adjustments.cogs / 100);
    const opex = Number(baseRow[mapping.operatingExpenses || 'operatingExpenses'] || 0) * (1 + adjustments.operatingExpenses / 100);
    const assets = Number(baseRow[mapping.totalAssets || 'totalAssets'] || 0) * (1 + adjustments.totalAssets / 100);
    const liab = Number(baseRow[mapping.totalLiabilities || 'totalLiabilities'] || 0) * (1 + adjustments.totalLiabilities / 100);

    // Recalculate derived values
    const gp = rev - cogs;
    const opInc = gp - opex;
    const intExp = Number(baseRow[mapping.interestExpense || 'interestExpense'] || 0);
    const taxExp = Number(baseRow[mapping.taxExpense || 'taxExpense'] || 0);
    const netInc = opInc - intExp - taxExp;
    const equity = assets - liab;

    const simRow: MappedDataRow = {
      ...baseRow,
      revenue: rev,
      cogs: cogs,
      operatingExpenses: opex,
      totalAssets: assets,
      totalLiabilities: liab,
      grossProfit: gp,
      operatingIncome: opInc,
      netIncome: netInc,
      shareholdersEquity: equity,
    };

    const m = calculateMetrics(simRow, null);
    const flags = analyzeRisks(m, industry);
    
    const requiredFields = ['revenue', 'totalAssets', 'netIncome', 'shareholdersEquity'];
    const mappedCount = requiredFields.filter(f => simRow[f as keyof MappedDataRow] !== undefined && simRow[f as keyof MappedDataRow] !== null && simRow[f as keyof MappedDataRow] !== '').length;
    
    const score = calculateHealthScore(flags, mappedCount >= 3);
    return { ...m, riskFlags: flags, healthScore: score };
  }, [baseRow, baseMetrics, adjustments, mapping, industry]);

  if (!baseMetrics || !scenarioMetrics) {
    return <div className="text-slate-500 text-sm">Select a company to begin scenario analysis.</div>;
  }

  const sliders = [
    { key: 'revenue', label: 'Revenue Growth', min: -50, max: 50 },
    { key: 'cogs', label: 'COGS Change', min: -30, max: 30 },
    { key: 'operatingExpenses', label: 'OpEx Change', min: -30, max: 30 },
    { key: 'totalAssets', label: 'Asset Base Change', min: -20, max: 50 },
    { key: 'totalLiabilities', label: 'Debt/Liabilities Change', min: -50, max: 100 },
  ];

  const diff = (key: keyof FinancialMetrics) => {
    const b = baseMetrics[key] as number | null;
    const s = scenarioMetrics[key] as number | null;
    if (b == null || s == null || b === 0) return null;
    return ((s - b) / Math.abs(b)) * 100;
  };

  const renderMetricRow = (label: string, key: keyof FinancialMetrics, isPct = false, isRatio = false) => {
    const b = baseMetrics[key] as number | null;
    const s = scenarioMetrics[key] as number | null;
    const d = diff(key);

    const format = (v: number | null) => {
      if (isPct) return fmt.pct(v);
      if (isRatio) return fmt.ratio(v);
      return fmt.money(v);
    };

    return (
      <div className="flex items-center justify-between py-2 border-b border-slate-700/50">
        <span className="text-sm text-slate-400">{label}</span>
        <div className="flex items-center gap-4">
          <span className="text-sm font-mono text-slate-500 w-24 text-right">{format(b)}</span>
          <span className="text-sm font-mono text-slate-200 w-24 text-right">{format(s)}</span>
          <span
            className={`text-xs font-mono w-16 text-right flex items-center justify-end gap-1 ${
              d == null || d === 0 ? 'text-slate-600' : d > 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {d != null && d !== 0 && (d > 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />)}
            {d != null ? `${Math.abs(d).toFixed(1)}%` : '-'}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-800/60 border border-slate-700/50 rounded-xl p-4">
        <div className="flex items-center gap-3">
          <SlidersHorizontal className="text-indigo-400" size={20} />
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Scenario Sandbox</h3>
            <p className="text-xs text-slate-500">Stress test assumptions and visualize impact</p>
          </div>
        </div>
        <select
          value={selectedCompany}
          onChange={(e) => setSelectedCompany(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none"
        >
          {companies.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 space-y-6">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-300">Adjustments</h4>
            <button
              onClick={() => setAdjustments({ revenue: 0, cogs: 0, operatingExpenses: 0, totalAssets: 0, totalLiabilities: 0 })}
              className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1 transition-colors"
            >
              <RefreshCcw size={12} /> Reset
            </button>
          </div>

          <div className="space-y-5">
            {sliders.map((s) => (
              <div key={s.key}>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-slate-400">{s.label}</span>
                  <span className={`font-mono font-bold ${adjustments[s.key as keyof typeof adjustments] > 0 ? 'text-emerald-400' : adjustments[s.key as keyof typeof adjustments] < 0 ? 'text-red-400' : 'text-slate-500'}`}>
                    {adjustments[s.key as keyof typeof adjustments] > 0 ? '+' : ''}
                    {adjustments[s.key as keyof typeof adjustments]}%
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  value={adjustments[s.key as keyof typeof adjustments]}
                  onChange={(e) => setAdjustments((prev) => ({ ...prev, [s.key]: Number(e.target.value) }))}
                  className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <div className="flex justify-between text-[10px] text-slate-600 mt-1 font-mono">
                  <span>{s.min}%</span>
                  <span>0%</span>
                  <span>+{s.max}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 flex flex-col items-center">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-4">Base Health</h4>
              <HealthGauge score={Math.round(baseMetrics.healthScore || 0)} />
            </div>
            <div className="bg-slate-800/60 border border-indigo-500/30 rounded-xl p-5 flex flex-col items-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500" />
              <h4 className="text-xs font-semibold text-indigo-300 uppercase tracking-wide mb-4">Scenario Health</h4>
              <HealthGauge score={Math.round(scenarioMetrics.healthScore || 0)} />
            </div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-700">
              <h4 className="text-sm font-semibold text-slate-300">Impact Analysis</h4>
              <div className="flex gap-4 text-xs font-medium text-slate-500 w-64 justify-end">
                <span className="w-24 text-right">Base</span>
                <span className="w-24 text-right text-indigo-300">Scenario</span>
                <span className="w-16 text-right">Δ</span>
              </div>
            </div>

            <div className="space-y-1">
              {renderMetricRow('Net Income', 'netIncome')}
              {renderMetricRow('Gross Margin', 'grossMargin', true)}
              {renderMetricRow('Net Margin', 'netMargin', true)}
              {renderMetricRow('Return on Equity', 'roe', true)}
              {renderMetricRow('Current Ratio', 'currentRatio', false, true)}
              {renderMetricRow('Debt to Equity', 'debtToEquity', false, true)}
              {renderMetricRow('Altman Z-Score', 'altmanZ', false, true)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
