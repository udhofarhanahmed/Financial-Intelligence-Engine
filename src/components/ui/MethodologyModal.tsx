import React, { useState } from 'react';
import { X, BookOpen, Calculator, ShieldCheck, Scale, Compass } from 'lucide-react';

interface MethodologyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MethodologyModal({ isOpen, onClose }: MethodologyModalProps) {
  const [activeSection, setActiveSection] = useState<'scoring' | 'altman' | 'accounting' | 'ratios'>('scoring');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
              <BookOpen size={18} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100">Financial Engine Methodology & Standards</h3>
              <p className="text-xs text-slate-400">Audited calculation formulas, statistical models, and validation logic</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 px-6 gap-2">
          {[
            { id: 'scoring', label: 'Health Scoring', icon: Compass },
            { id: 'altman', label: 'Altman Z Suite', icon: ShieldCheck },
            { id: 'accounting', label: 'Accounting Integrity', icon: Scale },
            { id: 'ratios', label: 'Ratio Directory', icon: Calculator },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id as any)}
                className={`py-3 px-3.5 text-xs font-medium border-b-2 flex items-center gap-2 transition-colors ${
                  activeSection === tab.id
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300">
          {activeSection === 'scoring' && (
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-slate-100">Category-Based Financial Health Engine</h4>
              <p className="text-slate-400 leading-relaxed">
                Rather than applying arbitrary additions or subtractions, our health index computes normalized scores (0 to 100) across 5 core corporate pillars. Each pillar evaluates key underlying metrics against empirically validated and industry-adjusted thresholds:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-1">
                  <span className="font-semibold text-indigo-300 block">1. Liquidity (Default 25%)</span>
                  <p className="text-[11px] text-slate-400">Current Ratio, Quick Ratio, and Cash-to-Asset buffers.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-1">
                  <span className="font-semibold text-emerald-300 block">2. Profitability (Default 25%)</span>
                  <p className="text-[11px] text-slate-400">Net Profit Margin, Operating Margin, Gross Margin, and ROE.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-1">
                  <span className="font-semibold text-amber-300 block">3. Solvency & Leverage (Default 20%)</span>
                  <p className="text-[11px] text-slate-400">Debt-to-Equity, Debt-to-Assets, and Interest Coverage.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-1">
                  <span className="font-semibold text-blue-300 block">4. Operating Efficiency (Default 15%)</span>
                  <p className="text-[11px] text-slate-400">Total Asset Turnover, Receivables Turnover, and Cash Flow conversion.</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-1 sm:col-span-2">
                  <span className="font-semibold text-purple-300 block">5. Period Growth (Default 15%)</span>
                  <p className="text-[11px] text-slate-400">Year-over-year or sequential Revenue and Net Income growth trajectories.</p>
                </div>
              </div>
              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                <strong>Configurable Weights:</strong> Category weights can be dynamically customized in the Settings tab. Weights are automatically re-normalized so total weight equals 100%. Missing metrics do not penalize healthy companies with zero; category scores normalize over available inputs.
              </div>
            </div>
          )}

          {activeSection === 'altman' && (
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-slate-100">Altman Z-Score Academic Specification</h4>
              <p className="text-slate-400 leading-relaxed">
                Edward Altman’s multivariate discriminant analysis models bankruptcy risk. Crucially, the model used must match the entity's capital structure:
              </p>
              <div className="space-y-3 pt-1">
                <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-indigo-300">Original Z-Score (1968) — Public Manufacturing</span>
                    <span className="font-mono text-[10px] text-slate-400">Safe: &gt;2.99 | Distress: &lt;1.81</span>
                  </div>
                  <div className="font-mono text-[11px] bg-slate-950 p-2 rounded text-indigo-300">
                    Z = 1.2·(WC/TA) + 1.4·(RE/TA) + 3.3·(EBIT/TA) + 0.6·(MarketCap/TL) + 0.999·(Sales/TA)
                  </div>
                  <p className="text-[11px] text-slate-400">
                    <strong>Audit Rule:</strong> Requires true Market Capitalization. If Market Cap is not provided in data, the engine automatically falls back to Altman Z' rather than fabricating a fake market cap!
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-emerald-300">Altman Z'-Score (1983) — Private Manufacturing</span>
                    <span className="font-mono text-[10px] text-slate-400">Safe: &gt;2.90 | Distress: &lt;1.23</span>
                  </div>
                  <div className="font-mono text-[11px] bg-slate-950 p-2 rounded text-emerald-300">
                    Z' = 0.717·(WC/TA) + 0.847·(RE/TA) + 3.107·(EBIT/TA) + 0.420·(BookEquity/TL) + 0.998·(Sales/TA)
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-amber-300">Altman Z''-Score (1993) — Non-Manufacturing & Emerging</span>
                    <span className="font-mono text-[10px] text-slate-400">Safe: &gt;2.60 | Distress: &lt;1.10</span>
                  </div>
                  <div className="font-mono text-[11px] bg-slate-950 p-2 rounded text-amber-300">
                    Z'' = 6.56·(WC/TA) + 3.26·(RE/TA) + 6.72·(EBIT/TA) + 1.05·(BookEquity/TL)
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Omits the Sales/TA ratio ($X_5$) to eliminate industry asset-turnover distortion.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'accounting' && (
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-slate-100">Accounting Equation Validation</h4>
              <p className="text-slate-400 leading-relaxed">
                Prior to computing ratios, our engine performs automated double-entry accounting reconciliation tests across every uploaded entity and period:
              </p>
              <div className="space-y-2.5">
                <div className="p-3 bg-slate-800/50 border border-slate-700/60 rounded-xl space-y-1">
                  <span className="font-semibold text-slate-200">Balance Sheet Identity</span>
                  <div className="font-mono text-indigo-300 text-[11px]">Assets = Total Liabilities + Total Shareholders' Equity</div>
                  <p className="text-[11px] text-slate-400">
                    Flags an alert if discrepancy exceeds 1% or $1,000, pinpointing reporting errors or unbalanced data tables.
                  </p>
                </div>
                <div className="p-3 bg-slate-800/50 border border-slate-700/60 rounded-xl space-y-1">
                  <span className="font-semibold text-slate-200">Income Statement Flow</span>
                  <div className="font-mono text-emerald-300 text-[11px]">Revenue - COGS = Gross Profit &nbsp;|&nbsp; Gross Profit - OpEx = Operating Income</div>
                  <p className="text-[11px] text-slate-400">
                    Verifies whether reported gross profit and operating margins accurately reconcile with expense lines.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'ratios' && (
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-slate-100">Financial Ratio Directory & Provenance</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-xl space-y-1">
                  <span className="font-semibold text-slate-200">Current Ratio</span>
                  <div className="font-mono text-indigo-300 text-[10px]">Current Assets / Current Liabilities</div>
                  <p className="text-[10px] text-slate-400">Standard benchmark: &gt; 1.5x (Safe), &lt; 1.0x (Risk)</p>
                </div>
                <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-xl space-y-1">
                  <span className="font-semibold text-slate-200">Quick Ratio (Acid Test)</span>
                  <div className="font-mono text-indigo-300 text-[10px]">(Cash + Marketable Sec + Receivables) / Current Liab</div>
                  <p className="text-[10px] text-slate-400">Excludes illiquid inventory. Standard benchmark: &gt; 1.0x</p>
                </div>
                <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-xl space-y-1">
                  <span className="font-semibold text-slate-200">DuPont 3-Way ROE</span>
                  <div className="font-mono text-indigo-300 text-[10px]">Net Margin × Asset Turnover × Equity Multiplier</div>
                  <p className="text-[10px] text-slate-400">Decomposes return on equity into profitability, efficiency, and financial leverage.</p>
                </div>
                <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-xl space-y-1">
                  <span className="font-semibold text-slate-200">Interest Coverage</span>
                  <div className="font-mono text-indigo-300 text-[10px]">Operating Income (EBIT) / Interest Expense</div>
                  <p className="text-[10px] text-slate-400">Benchmark: &gt; 3.0x (Safe), &lt; 1.5x (Distress)</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-950/60 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
