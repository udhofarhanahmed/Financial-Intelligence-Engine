export function generateAnnualTemplate(): string {
  const headers = [
    'company',
    'period',
    'revenue',
    'cogs',
    'operatingIncome',
    'netIncome',
    'totalAssets',
    'currentAssets',
    'inventory',
    'cash',
    'accountsReceivable',
    'totalLiabilities',
    'currentLiabilities',
    'totalDebt',
    'shareholdersEquity',
    'interestExpense',
    'operatingCashFlow',
    'capex',
  ];

  const rows = [
    ['Example Corp', 2023, 1000000, 600000, 200000, 150000, 2000000, 800000, 200000, 300000, 300000, 1200000, 400000, 800000, 800000, 40000, 180000, 50000],
    ['Example Corp', 2024, 1200000, 720000, 240000, 180000, 2400000, 960000, 240000, 360000, 360000, 1440000, 480000, 960000, 960000, 48000, 216000, 60000],
  ];

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function generateQuarterlyTemplate(): string {
  const headers = [
    'company',
    'period',
    'revenue',
    'cogs',
    'operatingIncome',
    'netIncome',
    'totalAssets',
    'currentAssets',
    'inventory',
    'cash',
    'accountsReceivable',
    'totalLiabilities',
    'currentLiabilities',
    'totalDebt',
    'shareholdersEquity',
    'interestExpense',
    'operatingCashFlow',
    'capex',
  ];

  const rows = [
    ['Example Corp', 202401, 280000, 168000, 56000, 42000, 2200000, 880000, 220000, 330000, 330000, 1320000, 440000, 880000, 880000, 44000, 50000, 15000],
    ['Example Corp', 202402, 300000, 180000, 60000, 45000, 2300000, 920000, 230000, 345000, 345000, 1380000, 460000, 920000, 920000, 46000, 54000, 15000],
  ];

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function downloadTemplate(type: 'annual' | 'quarterly'): void {
  const csv = type === 'annual' ? generateAnnualTemplate() : generateQuarterlyTemplate();
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${type}_template.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
