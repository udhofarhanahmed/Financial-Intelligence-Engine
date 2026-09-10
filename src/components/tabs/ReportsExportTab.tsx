import React, { useState } from 'react';
import { Download, FileText, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { generatePDF, generateCSVReport, downloadCSV } from '../../utils/pdf';
import { FinancialMetrics } from '../../types';
import { EmptyState } from '../ui/EmptyState';

interface ReportsExportTabProps {
  metrics: FinancialMetrics[];
  industry: string;
}

export function ReportsExportTab({ metrics, industry }: ReportsExportTabProps) {
  if (!metrics || metrics.length === 0) {
    return (
      <EmptyState
        icon="file"
        title="No Reports to Export"
        description="Upload a CSV/Excel file in the Data Doctor tab or enable demo data in Settings to generate PDF and CSV reports."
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

  const [isGenerating, setIsGenerating] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const handlePDF = async () => {
    if (!metrics.length) return;
    setIsGenerating(true);
    setSuccess(null);
    try {
      // Create a temporary element to render the report content
      const container = document.getElementById('pdf-export-container');
      if (container) {
        container.innerHTML = `
          <div style="font-family: sans-serif;">
            <h1 style="color: #1e293b; margin-bottom: 8px;">Financial Intelligence Report</h1>
            <p style="color: #64748b; margin-bottom: 24px;">Industry: ${industry} | Entities: ${new Set(metrics.map(m => m.company)).size}</p>
            
            <h2 style="color: #334155; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 16px;">Entity Overview</h2>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 32px; font-size: 12px;">
              <thead>
                <tr style="background-color: #f8fafc;">
                  <th style="padding: 8px; text-align: left; border-bottom: 2px solid #cbd5e1;">Entity</th>
                  <th style="padding: 8px; text-align: left; border-bottom: 2px solid #cbd5e1;">Period</th>
                  <th style="padding: 8px; text-align: right; border-bottom: 2px solid #cbd5e1;">Health Score</th>
                  <th style="padding: 8px; text-align: right; border-bottom: 2px solid #cbd5e1;">Net Margin</th>
                  <th style="padding: 8px; text-align: right; border-bottom: 2px solid #cbd5e1;">Current Ratio</th>
                </tr>
              </thead>
              <tbody>
                ${metrics.map(m => `
                  <tr>
                    <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${m.company}</td>
                    <td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${m.period}</td>
                    <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right;">${Math.round(m.healthScore)}</td>
                    <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right;">${m.netMargin != null ? (m.netMargin * 100).toFixed(1) + '%' : '-'}</td>
                    <td style="padding: 8px; border-bottom: 1px solid #e2e8f0; text-align: right;">${m.currentRatio != null ? m.currentRatio.toFixed(2) : '-'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
        
        await generatePDF('pdf-export-container', {
          title: 'Financial Intelligence Report',
          subtitle: `Industry: ${industry} | Entities: ${new Set(metrics.map(m => m.company)).size}`,
          includeCharts: true,
          includeMetrics: true,
          includeRisks: true
        });
        setSuccess('PDF report generated successfully');
      }
    } catch (error) {
      console.error('PDF generation failed:', error);
    } finally {
      setIsGenerating(false);
      setTimeout(() => setSuccess(null), 3000);
    }
  };

  const handleCSV = () => {
    if (!metrics.length) return;
    const csvContent = generateCSVReport(metrics);
    downloadCSV(csvContent, `financial_report_${new Date().toISOString().split('T')[0]}.csv`);
    setSuccess('CSV export downloaded successfully');
    setTimeout(() => setSuccess(null), 3000);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-6 text-center">
        <h2 className="text-xl font-bold text-slate-100 mb-2">Generate Reports</h2>
        <p className="text-sm text-slate-400 mb-8 max-w-md mx-auto">
          Export your financial analysis, risk insights, and health scores for sharing or offline review.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* PDF Export */}
          <button
            onClick={handlePDF}
            disabled={isGenerating || !metrics.length}
            className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl border-2 border-slate-700 bg-slate-800 hover:border-indigo-500 hover:bg-slate-700/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
          >
            <div className="p-4 bg-indigo-500/10 rounded-full group-hover:bg-indigo-500/20 transition-colors">
              <FileText size={32} className="text-indigo-400" />
            </div>
            <div>
              <div className="font-semibold text-slate-200">Executive Summary PDF</div>
              <div className="text-xs text-slate-500 mt-1">Includes charts, health scores, and risk flags</div>
            </div>
            <div className="mt-2 flex items-center gap-2 text-sm font-medium text-indigo-400">
              {isGenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Download size={16} />
                  Download PDF
                </>
              )}
            </div>
          </button>

          {/* CSV Export */}
          <button
            onClick={handleCSV}
            disabled={isGenerating || !metrics.length}
            className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl border-2 border-slate-700 bg-slate-800 hover:border-emerald-500 hover:bg-slate-700/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
          >
            <div className="p-4 bg-emerald-500/10 rounded-full group-hover:bg-emerald-500/20 transition-colors">
              <FileSpreadsheet size={32} className="text-emerald-400" />
            </div>
            <div>
              <div className="font-semibold text-slate-200">Raw Data & Metrics CSV</div>
              <div className="text-xs text-slate-500 mt-1">Full dataset with calculated ratios for Excel</div>
            </div>
            <div className="mt-2 flex items-center gap-2 text-sm font-medium text-emerald-400">
              <Download size={16} />
              Download CSV
            </div>
          </button>
        </div>

        {success && (
          <div className="mt-6 inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-2 rounded-lg text-sm font-medium animate-in fade-in slide-in-from-bottom-2">
            <CheckCircle2 size={16} />
            {success}
          </div>
        )}

        {!metrics.length && (
          <div className="mt-6 text-sm text-amber-400 bg-amber-500/10 border border-amber-500/30 p-3 rounded-lg inline-block">
            Upload data in the Data Doctor tab to generate reports.
          </div>
        )}
      </div>

      {/* Hidden container for PDF generation */}
      <div id="pdf-export-container" className="fixed top-[-9999px] left-[-9999px] w-[800px] bg-white text-black p-8">
        {/* PDF content is injected here by the utility function */}
      </div>
    </div>
  );
}
