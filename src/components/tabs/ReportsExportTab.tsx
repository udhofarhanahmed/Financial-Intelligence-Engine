import React, { useState } from 'react';
import { Download, FileText, FileSpreadsheet, CheckCircle2, TableProperties } from 'lucide-react';
import { FinancialMetrics } from '../../types';
import { EmptyState } from '../ui/EmptyState';

interface ReportsExportTabProps {
  metrics: FinancialMetrics[];
  industry: string;
}

export function ReportsExportTab({ metrics, industry }: ReportsExportTabProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  if (!metrics || metrics.length === 0) {
    return (
      <EmptyState
        icon="file"
        title="No Reports to Export"
        description="Upload a CSV/Excel file in the Data Doctor tab or enable demo data in Settings to generate Excel, PDF, and CSV reports."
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

  const handleExcel = async () => {
    if (!metrics.length) return;
    setIsGenerating(true);
    setSuccess(null);
    try {
      const { exportExcelReport } = await import('../../utils/exporting');
      exportExcelReport(metrics, industry);
      setSuccess('Multi-tab Excel workbook (.xlsx) downloaded successfully');
    } catch (err) {
      console.error('Excel generation failed:', err);
    } finally {
      setIsGenerating(false);
      setTimeout(() => setSuccess(null), 3500);
    }
  };

  const handlePDF = async () => {
    if (!metrics.length) return;
    setIsGenerating(true);
    setSuccess(null);
    try {
      const { exportVectorPDFReport } = await import('../../utils/exporting');
      exportVectorPDFReport(metrics, industry);
      setSuccess('Audited vector PDF report downloaded successfully');
    } catch (error) {
      console.error('PDF generation failed:', error);
    } finally {
      setIsGenerating(false);
      setTimeout(() => setSuccess(null), 3500);
    }
  };

  const handleCSV = async () => {
    if (!metrics.length) return;
    setIsGenerating(true);
    setSuccess(null);
    try {
      const { exportCSVReport } = await import('../../utils/exporting');
      exportCSVReport(metrics);
      setSuccess('RFC-4180 CSV export downloaded successfully');
    } catch (err) {
      console.error('CSV generation failed:', err);
    } finally {
      setIsGenerating(false);
      setTimeout(() => setSuccess(null), 3500);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-6">
        <div className="text-center mb-8">
          <h2 className="text-xl font-bold text-slate-100 mb-2">Professional Financial Exports</h2>
          <p className="text-sm text-slate-400 max-w-lg mx-auto">
            Generate publication-grade Excel workbooks, audited vector PDF summaries, and clean CSV datasets ready for stakeholders, board packs, and auditors.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Multi-Tab Excel */}
          <button
            onClick={handleExcel}
            disabled={isGenerating || !metrics.length}
            aria-busy={isGenerating}
            className="flex flex-col items-center justify-between p-6 rounded-xl border-2 border-slate-700 bg-slate-800 hover:border-emerald-500 hover:bg-slate-700/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed group text-center min-h-[220px]"
          >
            <div className="p-3.5 bg-emerald-500/10 rounded-full group-hover:bg-emerald-500/20 transition-colors">
              <TableProperties size={28} className="text-emerald-400" />
            </div>
            <div>
              <div className="font-semibold text-slate-200">Multi-Tab Excel (.xlsx)</div>
              <div className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                6 structured tabs: Summary, Statements, Ratios, DuPont, Altman Z, and Accounting Validation
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Download size={14} />
              {isGenerating ? 'Preparing export…' : 'Download XLSX'}
            </div>
          </button>

          {/* Audited PDF */}
          <button
            onClick={handlePDF}
            disabled={isGenerating || !metrics.length}
            aria-busy={isGenerating}
            className="flex flex-col items-center justify-between p-6 rounded-xl border-2 border-slate-700 bg-slate-800 hover:border-indigo-500 hover:bg-slate-700/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed group text-center min-h-[220px]"
          >
            <div className="p-3.5 bg-indigo-500/10 rounded-full group-hover:bg-indigo-500/20 transition-colors">
              <FileText size={28} className="text-indigo-400" />
            </div>
            <div>
              <div className="font-semibold text-slate-200">Audited PDF Report</div>
              <div className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Vector executive summary with insolvency zone classifications and accounting integrity notes
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-indigo-400">
              <Download size={14} />
              {isGenerating ? 'Preparing export…' : 'Download PDF'}
            </div>
          </button>

          {/* Standard CSV */}
          <button
            onClick={handleCSV}
            disabled={isGenerating || !metrics.length}
            aria-busy={isGenerating}
            className="flex flex-col items-center justify-between p-6 rounded-xl border-2 border-slate-700 bg-slate-800 hover:border-blue-500 hover:bg-slate-700/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed group text-center min-h-[220px]"
          >
            <div className="p-3.5 bg-blue-500/10 rounded-full group-hover:bg-blue-500/20 transition-colors">
              <FileSpreadsheet size={28} className="text-blue-400" />
            </div>
            <div>
              <div className="font-semibold text-slate-200">Raw & Derived CSV</div>
              <div className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                RFC-4180 compliant CSV table suitable for downstream Python, R, or BI tool pipelines
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-blue-400">
              <Download size={14} />
              {isGenerating ? 'Preparing export…' : 'Download CSV'}
            </div>
          </button>
        </div>

        {success && (
          <div className="mt-6 flex items-center justify-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-2.5 rounded-lg text-xs font-medium">
            <CheckCircle2 size={16} />
            {success}
          </div>
        )}
      </div>

      {/* Export Specifications and Integrity Notes */}
      <div className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-5 text-xs text-slate-400 space-y-2">
        <h4 className="font-semibold text-slate-300 uppercase tracking-wider text-[11px]">Audit and Method Transparency</h4>
        <p>
          All exported files are compiled strictly using client-side mathematical engines. No calculations rely on unverified defaults or simulated numbers. The Altman Z-Score model specification (Original Public, Z' Private, or Z'' Non-Manufacturing) is recorded alongside each record to ensure auditability.
        </p>
      </div>
    </div>
  );
}
