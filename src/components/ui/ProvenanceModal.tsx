import React from 'react';
import { X, Calculator, HelpCircle, CheckCircle, AlertTriangle } from 'lucide-react';
import { CalculationAudit } from '../../types';

interface ProvenanceModalProps {
  audit: CalculationAudit | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ProvenanceModal({ audit, isOpen, onClose }: ProvenanceModalProps) {
  if (!isOpen || !audit) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
              <Calculator size={18} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100">{audit.metricLabel}</h3>
              <p className="text-xs text-slate-400">{audit.category} · Calculation Provenance</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-sm">
          {/* Output Card */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 block mb-1">Result Value</span>
              <span className="text-2xl font-bold font-mono text-slate-100">{audit.formattedValue}</span>
            </div>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                audit.status === 'REPORTED'
                  ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                  : audit.status === 'DERIVED'
                  ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
                  : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
              }`}
            >
              {audit.status === 'REPORTED' ? 'Directly Reported' : audit.status === 'DERIVED' ? 'Mathematically Derived' : 'Unavailable / Missing'}
            </span>
          </div>

          {/* Mathematical Formula */}
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Formula Definition
            </span>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 font-mono text-xs text-indigo-300">
              {audit.formula}
            </div>
          </div>

          {/* Inputs Table */}
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Underlying Inputs
            </span>
            <div className="border border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-800/80 bg-slate-950/40">
              {audit.inputs.map((inp, idx) => (
                <div key={idx} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                  <div>
                    <span className="font-medium text-slate-200 block">{inp.name}</span>
                    <span className="text-[10px] text-slate-500">Source: {inp.source}</span>
                  </div>
                  <span className="font-mono text-slate-300 font-semibold">{inp.formatted}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Explanation */}
          <div className="bg-slate-800/30 border border-slate-700/40 rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <HelpCircle size={13} className="text-indigo-400" />
              <span>Explanation & Method</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{audit.explanation}</p>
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
