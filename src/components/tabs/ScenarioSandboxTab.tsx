import React, { useState, useMemo } from 'react';
import { SlidersHorizontal, RefreshCcw, TrendingUp, TrendingDown, BookmarkPlus, Check, Trash2 } from 'lucide-react';
import { HealthGauge } from '../ui/HealthGauge';
import { calculateMetrics } from '../../utils/financial';
import { applyMapping } from '../../utils/mapping';
import { fmt } from '../../utils/formatting';
import { FinancialMetrics, RawDataRow, MappedDataRow, ColumnMapping } from '../../types';
import { EmptyState } from '../ui/EmptyState';

interface ScenarioSandboxTabProps {
  rawData: RawDataRow[];
  mapping: ColumnMapping;
  industry: string;
}

export function ScenarioSandboxTab({ rawData, mapping, industry }: ScenarioSandboxTabProps) {
  const companies = [...new Set((rawData ?? []).map((r) => String(r[mapping.company || ''] || '')))].filter(Boolean);
  const [selectedCompany, setSelectedCompany] = useState('');
  const activeCompany = companies.includes(selectedCompany) ? selectedCompany : companies[0] ?? '';

  const [scenarioName, setScenarioName] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [adjustments, setAdjustments] = useState({
    revenue: 0,
    cogs: 0,
    operatingExpenses: 0,
    totalAssets: 0,
    totalLiabilities: 0,
  });

  const { mappedBaseRow, mappedPrevRow } = useMemo(() => {
    if (!activeCompany) return { mappedBaseRow: null, mappedPrevRow: null };
    const rawCompanyRows = rawData.filter((r) => String(r[mapping.company || '']) === activeCompany);
    
    // Sort chronologically
    const sorted = [...rawCompanyRows].sort((a, b) => {
      const pA = Number(a[mapping.period || '']) || 0;
      const pB = Number(b[mapping.period || '']) || 0;
      return pA - pB;
    });

    const mapped = applyMapping(sorted, mapping);
    const latest = mapped[mapped.length - 1] ?? null;
    const prev = mapped.length > 1 ? mapped[mapped.length - 2] : null;

    return { mappedBaseRow: latest, mappedPrevRow: prev };
  }, [rawData, mapping, activeCompany]);

  const baseMetrics = useMemo(() => {
    if (!mappedBaseRow) return null;
    return calculateMetrics(mappedBaseRow, mappedPrevRow, industry);
  }, [mappedBaseRow, mappedPrevRow, industry]);

  const scenarioMetrics = useMemo(() => {
    if (!mappedBaseRow) return null;

    // Adjust revenue, cogs, opex, assets, liabilities safely without assuming 0
    const rev = mappedBaseRow.revenue != null
      ? mappedBaseRow.revenue * (1 + adjustments.revenue / 100)
      : null;

    const cogs = mappedBaseRow.cogs != null
      ? mappedBaseRow.cogs * (1 + adjustments.cogs / 100)
      : null;

    const opex = mappedBaseRow.operatingExpenses != null
      ? mappedBaseRow.operatingExpenses * (1 + adjustments.operatingExpenses / 100)
      : null;

    const assets = mappedBaseRow.totalAssets != null
      ? mappedBaseRow.totalAssets * (1 + adjustments.totalAssets / 100)
      : null;

    const liab = mappedBaseRow.totalLiabilities != null
      ? mappedBaseRow.totalLiabilities * (1 + adjustments.totalLiabilities / 100)
      : null;

    // Derived accounting flow
    let gp: number | null = null;
    if (rev != null && cogs != null) {
      gp = rev - cogs;
    } else if (mappedBaseRow.grossProfit != null) {
      gp = mappedBaseRow.grossProfit * (1 + adjustments.revenue / 100);
    }

    let opInc: number | null = null;
    if (gp != null && opex != null) {
      opInc = gp - opex;
    } else if (mappedBaseRow.operatingIncome != null) {
      opInc = mappedBaseRow.operatingIncome * (1 + (adjustments.revenue - adjustments.cogs) / 100);
    }

    let netInc: number | null = null;
    if (opInc != null) {
      const intExp = mappedBaseRow.interestExpense ?? 0;
      const taxExp = mappedBaseRow.taxExpense ?? 0;
      netInc = opInc - intExp - taxExp;
    } else if (mappedBaseRow.netIncome != null) {
      netInc = mappedBaseRow.netIncome * (1 + adjustments.revenue / 100);
    }

    let equity: number | null = null;
    if (assets != null && liab != null) {
      equity = assets - liab;
    } else if (mappedBaseRow.shareholdersEquity != null) {
      equity = mappedBaseRow.shareholdersEquity;
    }

    const simRow: MappedDataRow = {
      ...mappedBaseRow,
      revenue: rev ?? undefined,
      cogs: cogs ?? undefined,
      operatingExpenses: opex ?? undefined,
      totalAssets: assets ?? undefined,
      totalLiabilities: liab ?? undefined,
      grossProfit: gp ?? undefined,
      operatingIncome: opInc ?? undefined,
      netIncome: netInc ?? undefined,
      shareholdersEquity: equity ?? undefined,
    };

    return calculateMetrics(simRow, mappedPrevRow, industry);
  }, [mappedBaseRow, mappedPrevRow, adjustments, industry]);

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
          value={activeCompany}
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

          {/* Save Scenario Form & Saved Scenarios List */}
          <div className="pt-4 border-t border-slate-700/60 space-y-3">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">Save Scenario Model</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Scenario Name (e.g. Downturn -15%)"
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-indigo-500"
              />
              <button
                disabled={!scenarioName.trim()}
                onClick={() => {
                  try {
                    const saved = JSON.parse(localStorage.getItem('fie_saved_scenarios') || '[]');
                    const newScenario = {
                      id: `scen_${Date.now()}`,
                      name: scenarioName.trim(),
                      company: activeCompany,
                      params: adjustments,
                      createdAt: new Date().toISOString(),
                    };
                    const updated = [newScenario, ...saved];
                    localStorage.setItem('fie_saved_scenarios', JSON.stringify(updated));
                    setScenarioName('');
                    setSavedSuccess(true);
                    setTimeout(() => setSavedSuccess(false), 2500);
                  } catch (e) {
                    console.error('Failed to save scenario', e);
                  }
                }}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors shrink-0"
              >
                {savedSuccess ? <Check size={13} className="text-emerald-300" /> : <BookmarkPlus size={13} />}
                <span>{savedSuccess ? 'Saved!' : 'Save'}</span>
              </button>
            </div>

            {/* Saved Scenarios Selector */}
            {(() => {
              try {
                const savedList = JSON.parse(localStorage.getItem('fie_saved_scenarios') || '[]');
                if (savedList.length === 0) return null;

                return (
                  <div className="pt-2 space-y-1.5">
                    <span className="text-[11px] font-medium text-slate-400">Load Saved Scenario:</span>
                    <div className="space-y-1 max-h-36 overflow-y-auto">
                      {savedList.map((scen: any) => (
                        <div
                          key={scen.id}
                          className="flex items-center justify-between bg-slate-900/80 border border-slate-700/60 rounded-lg px-2.5 py-1.5 text-xs hover:border-slate-600"
                        >
                          <button
                            onClick={() => {
                              if (scen.params) {
                                setAdjustments(scen.params);
                              }
                              if (scen.company && companies.includes(scen.company)) {
                                setSelectedCompany(scen.company);
                              }
                            }}
                            className="text-left flex-1 text-slate-200 hover:text-indigo-400 transition-colors font-medium truncate"
                            title="Click to apply scenario adjustments"
                          >
                            {scen.name}
                            <span className="text-[10px] text-slate-500 ml-1.5">({scen.company || 'All'})</span>
                          </button>
                          <button
                            onClick={() => {
                              const updated = savedList.filter((s: any) => s.id !== scen.id);
                              localStorage.setItem('fie_saved_scenarios', JSON.stringify(updated));
                              setSavedSuccess(false);
                            }}
                            className="text-slate-500 hover:text-red-400 p-1 transition-colors"
                            title="Delete scenario"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              } catch {
                return null;
              }
            })()}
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
