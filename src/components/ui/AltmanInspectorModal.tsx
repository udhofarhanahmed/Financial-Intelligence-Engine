import React from 'react';
import { X, ShieldAlert, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { AltmanZResult } from '../../types';

interface AltmanInspectorModalProps {
  altman: AltmanZResult | null | undefined;
  companyName: string;
  period: number;
  isOpen: boolean;
  onClose: () => void;
}

export function AltmanInspectorModal({
  altman,
  companyName,
  period,
  isOpen,
  onClose,
}: AltmanInspectorModalProps) {
  if (!isOpen || !altman) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
              <ShieldAlert size={20} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100">{altman.modelName}</h3>
              <p className="text-xs text-slate-400">
                {companyName} · Period {period}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Score & Zone summary banner */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-slate-400 block mb-1">Composite Score</span>
              <span className="text-3xl font-extrabold font-mono text-slate-100">
                {altman.score != null ? altman.score.toFixed(2) : 'N/A'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block mb-1">Solvency Classification</span>
              <span
                className={`text-xs px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1.5 ${
                  altman.zone === 'SAFE'
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : altman.zone === 'GREY'
                    ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                    : altman.zone === 'DISTRESS'
                    ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                    : 'bg-slate-700/40 text-slate-400 border border-slate-600/40'
                }`}
              >
                {altman.zone === 'SAFE' && <CheckCircle size={13} />}
                {altman.zone === 'GREY' && <AlertTriangle size={13} />}
                {altman.zone === 'DISTRESS' && <ShieldAlert size={13} />}
                {altman.zoneLabel}
              </span>
            </div>
          </div>

          {/* Warning notice if applicable */}
          {altman.warning && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-300">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <p className="leading-relaxed">{altman.warning}</p>
            </div>
          )}

          {/* Factors Table */}
          <div>
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Factor Breakdown & Weighted Contributions
            </h4>
            <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40 divide-y divide-slate-800/80">
              {altman.components.map((comp) => (
                <div key={comp.code} className="p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-200">
                      [{comp.code}] {comp.name}
                    </span>
                    <span className="font-mono text-indigo-400 font-bold">
                      {comp.weightedValue != null
                        ? `${comp.weightedValue >= 0 ? '+' : ''}${comp.weightedValue.toFixed(3)}`
                        : 'N/A'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      Factor: <span className="font-mono text-slate-300">{comp.factorValue != null ? comp.factorValue.toFixed(3) : 'Missing'}</span> × Coeff: <span className="font-mono text-slate-300">{comp.coefficient}</span>
                    </span>
                    <span className="text-[10px] text-slate-500 italic">{comp.formula}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Applicability note */}
          <div className="bg-slate-800/30 border border-slate-700/40 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-slate-400">
            <Info size={15} className="shrink-0 text-slate-400 mt-0.5" />
            <p className="leading-relaxed">{altman.applicability}</p>
          </div>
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
