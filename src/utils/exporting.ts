import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import { FinancialMetrics } from '../types';
import { fmt } from './formatting';

/**
 * Multi-Tab Excel Workbook Export using SheetJS
 */
export function exportExcelReport(
  metrics: FinancialMetrics[],
  industry: string,
  filename?: string
): void {
  const wb = XLSX.utils.book_new();

  // Tab 1: Executive Summary
  const summaryRows = metrics.map((m) => ({
    Company: m.company,
    Period: m.period,
    'Health Score (0-100)': m.healthScore ?? 'N/A',
    'Health Rating': m.healthDetails?.rating ?? 'N/A',
    'Revenue ($)': m.revenue ?? 'N/A',
    'Net Income ($)': m.netIncome ?? 'N/A',
    'Free Cash Flow ($)': m.freeCashFlow ?? 'N/A',
    'Net Margin (%)': m.netMargin != null ? (m.netMargin * 100).toFixed(2) + '%' : 'N/A',
    'ROE (%)': m.roe != null ? (m.roe * 100).toFixed(2) + '%' : 'N/A',
    'Current Ratio (x)': m.currentRatio != null ? m.currentRatio.toFixed(2) : 'N/A',
    'Debt to Equity (x)': m.debtToEquity != null ? m.debtToEquity.toFixed(2) : 'N/A',
    'Altman Z-Score': m.altmanZ ?? 'N/A',
    'Altman Zone': m.altmanDetails?.zoneLabel ?? 'N/A',
    'Balance Sheet Balanced': m.accountingValidation?.balanceSheetBalanced === true ? 'Yes' : m.accountingValidation?.balanceSheetBalanced === false ? 'No' : 'Unverified',
    'Key Strengths': m.healthDetails?.strengths?.slice(0, 2).join('; ') ?? 'None flagged',
    'Key Weaknesses': m.healthDetails?.weaknesses?.slice(0, 2).join('; ') ?? 'None flagged',
  }));
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive Summary');

  // Tab 2: Financial Statements
  const statementRows = metrics.map((m) => ({
    Company: m.company,
    Period: m.period,
    Revenue: m.revenue,
    NetIncome: m.netIncome,
    TotalAssets: m.totalAssets,
    ShareholdersEquity: m.shareholdersEquity,
    TotalDebt: m.totalDebt,
    Cash: m.cash,
    WorkingCapital: m.workingCapital,
    NetDebt: m.netDebt,
    FreeCashFlow: m.freeCashFlow,
  }));
  const wsStatements = XLSX.utils.json_to_sheet(statementRows);
  XLSX.utils.book_append_sheet(wb, wsStatements, 'Financial Statements');

  // Tab 3: Financial Ratios
  const ratioRows = metrics.map((m) => ({
    Company: m.company,
    Period: m.period,
    GrossMargin: m.grossMargin,
    OperatingMargin: m.operatingMargin,
    NetMargin: m.netMargin,
    ROA: m.roa,
    ROE: m.roe,
    EBITDAMargin: m.ebitdaMargin,
    CurrentRatio: m.currentRatio,
    QuickRatio: m.quickRatio,
    CashRatio: m.cashRatio,
    DebtToEquity: m.debtToEquity,
    DebtToAssets: m.debtToAssets,
    InterestCoverage: m.interestCoverage,
    AssetTurnover: m.assetTurnover,
    InventoryTurnover: m.inventoryTurnover,
    ReceivablesTurnover: m.receivablesTurnover,
  }));
  const wsRatios = XLSX.utils.json_to_sheet(ratioRows);
  XLSX.utils.book_append_sheet(wb, wsRatios, 'Ratios & Margins');

  // Tab 4: DuPont 3-Way Analysis
  const dupontRows = metrics.map((m) => ({
    Company: m.company,
    Period: m.period,
    'Net Profit Margin': m.dupontNetMargin,
    'Asset Turnover': m.dupontAssetTurnover,
    'Equity Multiplier': m.dupontEquityMultiplier,
    'DuPont ROE': m.dupontROE,
  }));
  const wsDuPont = XLSX.utils.json_to_sheet(dupontRows);
  XLSX.utils.book_append_sheet(wb, wsDuPont, 'DuPont Analysis');

  // Tab 5: Altman Z-Score
  const altmanRows = metrics.map((m) => ({
    Company: m.company,
    Period: m.period,
    Model: m.altmanDetails?.modelName ?? 'N/A',
    Score: m.altmanZ,
    Zone: m.altmanDetails?.zoneLabel ?? 'N/A',
    'X1 (WC/TA)': m._wc_ta,
    'X2 (RE/TA)': m._re_ta,
    'X3 (EBIT/TA)': m._ebit_ta,
    'X4 (Equity/TL)': m._mve_tl,
    'X5 (Sales/TA)': m._s_ta,
    Warning: m.altmanDetails?.warning ?? 'None',
  }));
  const wsAltman = XLSX.utils.json_to_sheet(altmanRows);
  XLSX.utils.book_append_sheet(wb, wsAltman, 'Altman Z-Score');

  // Tab 6: Accounting Equation Reconciliation
  const acctRows = metrics.map((m) => ({
    Company: m.company,
    Period: m.period,
    'Balance Sheet Balanced': m.accountingValidation?.balanceSheetBalanced,
    'BS Discrepancy': m.accountingValidation?.balanceSheetDiscrepancy,
    'BS Discrepancy %': m.accountingValidation?.balanceSheetDiscrepancyPct,
    'Gross Profit Reconciled': m.accountingValidation?.grossProfitReconciled,
    'Operating Income Reconciled': m.accountingValidation?.operatingIncomeReconciled,
    'Net Income Reconciled': m.accountingValidation?.netIncomeReconciled,
    Notes: m.accountingValidation?.notes?.join('; ') ?? 'None',
  }));
  const wsAcct = XLSX.utils.json_to_sheet(acctRows);
  XLSX.utils.book_append_sheet(wb, wsAcct, 'Accounting Validation');

  const name = filename || `financial_intelligence_report_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, name);
}

/**
 * Native Vector PDF Report Generator
 * Does not rely on html2canvas or hidden DOM nodes; renders crisp vector typography and tables.
 */
export function exportVectorPDFReport(
  metrics: FinancialMetrics[],
  industry: string,
  filename?: string
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = margin;

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('FINANCIAL INTELLIGENCE ENGINE', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(
    `Audited Financial & Solvency Report · Industry: ${industry.toUpperCase()} · Entities: ${new Set(metrics.map((m) => m.company)).size}`,
    margin,
    19
  );
  doc.text(`Generated: ${new Date().toLocaleDateString()} | Financial Intelligence Engine`, margin, 24);

  y = 36;

  // Executive Overview Section
  doc.setTextColor(30, 41, 59); // slate-800
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Executive Health & Solvency Summary', margin, y);
  y += 6;

  // Table Header
  const colWidths = [38, 18, 24, 26, 26, 26, 24];
  const colHeaders = ['Company', 'Period', 'Health', 'Revenue', 'Net Margin', 'ROE', 'Altman Z'];

  doc.setFillColor(241, 245, 249); // slate-100
  doc.rect(margin, y, pageWidth - margin * 2, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);

  let curX = margin + 2;
  colHeaders.forEach((h, i) => {
    doc.text(h, curX, y + 4.8);
    curX += colWidths[i];
  });
  y += 8;

  // Table Rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);

  metrics.forEach((m) => {
    if (y > pageHeight - 25) {
      doc.addPage();
      y = margin;
    }

    doc.setFillColor(255, 255, 255);
    doc.rect(margin, y, pageWidth - margin * 2, 6.5, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 6.5, pageWidth - margin, y + 6.5);

    let x = margin + 2;
    doc.setTextColor(15, 23, 42);
    doc.text(m.company.substring(0, 20), x, y + 4.5);
    x += colWidths[0];

    doc.text(String(m.period), x, y + 4.5);
    x += colWidths[1];

    const healthText = m.healthScore != null ? `${m.healthScore}/100` : 'N/A';
    doc.text(healthText, x, y + 4.5);
    x += colWidths[2];

    doc.text(fmt.money(m.revenue), x, y + 4.5);
    x += colWidths[3];

    doc.text(fmt.pct(m.netMargin), x, y + 4.5);
    x += colWidths[4];

    doc.text(fmt.pct(m.roe), x, y + 4.5);
    x += colWidths[5];

    const zText = m.altmanZ != null ? `${m.altmanZ.toFixed(2)} (${m.altmanDetails?.zone || 'N/A'})` : 'N/A';
    doc.text(zText, x, y + 4.5);

    y += 7;
  });

  y += 6;

  // Accounting & Model Verification Box
  if (y > pageHeight - 50) {
    doc.addPage();
    y = margin;
  }

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 36, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text('METHODOLOGICAL INTEGRITY & PROVENANCE', margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('• Accounting Equation Enforcement: Balance sheet identity (Assets = Liabilities + Equity) validated per period.', margin + 4, y + 13);
  doc.text('• No Fabricated Equity: Original Altman Z requires true Market Cap; private entities utilize Altman Z\' or Z\'\'-Score.', margin + 4, y + 18);
  doc.text('• Missing Data Handling: Missing variables propagate strictly as null and are never defaulted to zero.', margin + 4, y + 23);
  doc.text('• Local Processing: 100% computed client-side within your browser sandbox with zero external data transmission.', margin + 4, y + 28);

  // Footers
  const pageCount = doc.internal.pages.length - 1;
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Financial Intelligence Engine · Page ${i} of ${pageCount}`,
      margin,
      pageHeight - 6
    );
    doc.text(
      'Strictly Confidential · For Analytical Purposes Only',
      pageWidth - margin - 60,
      pageHeight - 6
    );
  }

  const outName = filename || `financial_report_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(outName);
}

/**
 * Standard RFC-4180 CSV Exporter
 */
export function exportCSVReport(metrics: FinancialMetrics[], filename?: string): void {
  const headers = [
    'Company',
    'Period',
    'Revenue',
    'NetIncome',
    'TotalAssets',
    'ShareholdersEquity',
    'TotalDebt',
    'Cash',
    'HealthScore',
    'HealthRating',
    'GrossMargin',
    'OperatingMargin',
    'NetMargin',
    'ROA',
    'ROE',
    'CurrentRatio',
    'QuickRatio',
    'DebtToEquity',
    'InterestCoverage',
    'AssetTurnover',
    'AltmanZ',
    'AltmanZone',
    'BalanceSheetBalanced',
  ];

  const escapeCSV = (val: any) => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = metrics.map((m) => [
    escapeCSV(m.company),
    escapeCSV(m.period),
    escapeCSV(m.revenue),
    escapeCSV(m.netIncome),
    escapeCSV(m.totalAssets),
    escapeCSV(m.shareholdersEquity),
    escapeCSV(m.totalDebt),
    escapeCSV(m.cash),
    escapeCSV(m.healthScore),
    escapeCSV(m.healthDetails?.rating),
    escapeCSV(m.grossMargin),
    escapeCSV(m.operatingMargin),
    escapeCSV(m.netMargin),
    escapeCSV(m.roa),
    escapeCSV(m.roe),
    escapeCSV(m.currentRatio),
    escapeCSV(m.quickRatio),
    escapeCSV(m.debtToEquity),
    escapeCSV(m.interestCoverage),
    escapeCSV(m.assetTurnover),
    escapeCSV(m.altmanZ),
    escapeCSV(m.altmanDetails?.zone),
    escapeCSV(m.accountingValidation?.balanceSheetBalanced),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `financial_report_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
