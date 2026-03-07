import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { FinancialMetrics } from '../types';

export interface PDFReportOptions {
  title: string;
  subtitle: string;
  includeCharts: boolean;
  includeMetrics: boolean;
  includeRisks: boolean;
}

export async function generatePDF(
  elementId: string,
  options: PDFReportOptions
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) throw new Error('Element not found');

  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: '#0f172a',
    logging: false,
  });

  const imgData = canvas.toDataURL('image/png');

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  const imgWidth = pdfWidth;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = 0;

  // Header
  pdf.setFillColor(15, 23, 42);
  pdf.rect(0, 0, pdfWidth, 30, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(16);
  pdf.text(options.title, 10, 15);
  pdf.setFontSize(10);
  pdf.text(options.subtitle, 10, 22);
  pdf.text(`Generated: ${new Date().toLocaleDateString()}`, 10, 27);

  // Content
  pdf.addImage(imgData, 'PNG', 0, 30, imgWidth, imgHeight);
  heightLeft -= pdfHeight - 30;

  // Add pages if needed
  while (heightLeft >= 0) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, position + 30, imgWidth, imgHeight);
    heightLeft -= pdfHeight;
  }

  // Footer
  const pageCount = (pdf as any).getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text(
      `Financial Intelligence Engine v6.0 · Page ${i} of ${pageCount}`,
      10,
      pdfHeight - 5
    );
    pdf.text(
      'All data processed locally · No data transmitted',
      pdfWidth - 60,
      pdfHeight - 5
    );
  }

  pdf.save(`financial_report_${new Date().toISOString().split('T')[0]}.pdf`);
}

export function generateCSVReport(metrics: FinancialMetrics[]): string {
  const headers = [
    'Company',
    'Period',
    'Revenue',
    'NetIncome',
    'TotalAssets',
    'HealthScore',
    'NetMargin',
    'ROE',
    'DebtToEquity',
    'CurrentRatio',
    'AltmanZ',
  ];

  const rows = metrics.map((m) => [
    m.company,
    m.period,
    m.revenue ?? '',
    m.netIncome ?? '',
    m.totalAssets ?? '',
    Math.round(m.healthScore),
    m.netMargin != null ? (m.netMargin * 100).toFixed(2) : '',
    m.roe != null ? (m.roe * 100).toFixed(2) : '',
    m.debtToEquity != null ? m.debtToEquity.toFixed(2) : '',
    m.currentRatio != null ? m.currentRatio.toFixed(2) : '',
    m.altmanZ != null ? m.altmanZ.toFixed(2) : '',
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function downloadCSV(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
