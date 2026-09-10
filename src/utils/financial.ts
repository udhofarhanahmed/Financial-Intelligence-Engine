import { MappedDataRow, FinancialMetrics, RiskFlag } from '../types';
import { INDUSTRIES } from '../constants/industries';
import { safeDiv } from './formatting';

export function calculateMetrics(row: MappedDataRow, prevRow: MappedDataRow | null = null): FinancialMetrics {
  const r = row;
  const grossProfit = r.grossProfit ?? ((r.revenue ?? 0) - (r.cogs ?? 0));
  const ebit = r.operatingIncome ?? null;
  const ebitda = (r.operatingIncome !== null && r.depreciationAmortization !== null) 
    ? r.operatingIncome + r.depreciationAmortization 
    : null;

  const metrics: FinancialMetrics = {
    // Identity
    company: r.company ?? 'Unknown',
    period: r.period ?? 0,
    // Raw
    revenue: r.revenue ?? null,
    netIncome: r.netIncome ?? null,
    totalAssets: r.totalAssets ?? null,
    shareholdersEquity: r.shareholdersEquity ?? null,
    totalDebt: r.totalDebt ?? null,
    cash: r.cash ?? null,
    // Liquidity
    currentRatio: safeDiv(r.currentAssets, r.currentLiabilities),
    quickRatio: safeDiv((r.currentAssets ?? 0) - (r.inventory ?? 0), r.currentLiabilities),
    cashRatio: safeDiv(r.cash, r.currentLiabilities),
    workingCapital: (r.currentAssets ?? 0) - (r.currentLiabilities ?? 0),
    // Profitability
    grossMargin: safeDiv(grossProfit, r.revenue),
    operatingMargin: safeDiv(r.operatingIncome, r.revenue),
    netMargin: safeDiv(r.netIncome, r.revenue),
    roa: safeDiv(r.netIncome, r.totalAssets),
    roe: safeDiv(r.netIncome, r.shareholdersEquity),
    ebitdaMargin: safeDiv(ebitda, r.revenue),
    // Leverage
    debtToEquity: safeDiv(r.totalDebt, r.shareholdersEquity),
    debtToAssets: safeDiv(r.totalDebt, r.totalAssets),
    interestCoverage: safeDiv(ebit, r.interestExpense),
    netDebt: (r.totalDebt ?? 0) - (r.cash ?? 0),
    // Efficiency
    assetTurnover: safeDiv(r.revenue, r.totalAssets),
    inventoryTurnover: r.inventory ? safeDiv(r.cogs ?? grossProfit, r.inventory) : null,
    receivablesTurnover: r.accountsReceivable ? safeDiv(r.revenue, r.accountsReceivable) : null,
    // DuPont
    equityMultiplier: safeDiv(r.totalAssets, r.shareholdersEquity),
    // Altman Z-Score components
    _wc_ta: safeDiv((r.currentAssets ?? 0) - (r.currentLiabilities ?? 0), r.totalAssets),
    _re_ta: r.retainedEarnings !== undefined ? safeDiv(r.retainedEarnings, r.totalAssets) : null,
    _ebit_ta: safeDiv(ebit, r.totalAssets),
    _mve_tl: safeDiv((r.shareholdersEquity ?? 0) * 1.2, r.totalLiabilities ?? r.totalDebt),
    _s_ta: safeDiv(r.revenue, r.totalAssets),
    // Free Cash Flow
    freeCashFlow: r.operatingCashFlow ? (r.operatingCashFlow - (r.capex ?? 0)) : null,
    // Placeholders
    altmanZ: null,
    dupontNetMargin: null,
    dupontAssetTurnover: null,
    dupontEquityMultiplier: null,
    dupontROE: null,
    revenueGrowth: null,
    netIncomeGrowth: null,
    assetGrowth: null,
    riskFlags: [],
    healthScore: 50,
  };

  // Altman Z-Score
  if (metrics._wc_ta !== null && metrics._re_ta !== null) {
    metrics.altmanZ =
      1.2 * (metrics._wc_ta ?? 0) +
      1.4 * (metrics._re_ta ?? 0) +
      3.3 * (metrics._ebit_ta ?? 0) +
      0.6 * (metrics._mve_tl ?? 0) +
      1.0 * (metrics._s_ta ?? 0);
  }

  // DuPont ROE decomposition
  metrics.dupontNetMargin = metrics.netMargin;
  metrics.dupontAssetTurnover = metrics.assetTurnover;
  metrics.dupontEquityMultiplier = metrics.equityMultiplier;
  if (metrics.netMargin !== null && metrics.assetTurnover !== null && metrics.equityMultiplier !== null) {
    metrics.dupontROE = metrics.netMargin * metrics.assetTurnover * metrics.equityMultiplier;
  }

  // Growth (if prev row available)
  if (prevRow) {
    metrics.revenueGrowth = safeDiv((r.revenue ?? 0) - (prevRow.revenue ?? 0), prevRow.revenue);
    metrics.netIncomeGrowth = safeDiv((r.netIncome ?? 0) - (prevRow.netIncome ?? 0), Math.abs(prevRow.netIncome ?? 1));
    metrics.assetGrowth = safeDiv((r.totalAssets ?? 0) - (prevRow.totalAssets ?? 0), prevRow.totalAssets);
  }

  return metrics;
}

export function analyzeRisks(metrics: FinancialMetrics, industryKey: string = 'default'): RiskFlag[] {
  const thresholds = INDUSTRIES[industryKey]?.thresholds || INDUSTRIES.default.thresholds;
  const flags: RiskFlag[] = [];

  const check = (
    key: keyof typeof thresholds,
    value: number | null,
    label: string,
    category: string,
    lowBetter: boolean = false
  ) => {
    if (value === null || value === undefined) return;
    const [danger, good] = thresholds[key] || [];
    if (danger === undefined || good === undefined) return;

    const isGood = lowBetter ? value <= good : value >= good;
    const isDanger = lowBetter ? value >= danger : value <= danger;

    if (isDanger) {
      flags.push({ key, label, value, threshold: danger, severity: 'HIGH', category, lowBetter });
    } else if (!isGood) {
      flags.push({ key, label, value, threshold: good, severity: 'MEDIUM', category, lowBetter });
    } else {
      flags.push({ key, label, value, threshold: good, severity: 'STRENGTH', category, lowBetter });
    }
  };

  check('currentRatio', metrics.currentRatio, 'Current Ratio', 'Liquidity');
  check('quickRatio', metrics.quickRatio, 'Quick Ratio', 'Liquidity');
  check('cashRatio', metrics.cashRatio, 'Cash Ratio', 'Liquidity');
  check('grossMargin', metrics.grossMargin, 'Gross Margin', 'Profitability');
  check('operatingMargin', metrics.operatingMargin, 'Operating Margin', 'Profitability');
  check('netMargin', metrics.netMargin, 'Net Margin', 'Profitability');
  check('roa', metrics.roa, 'Return on Assets', 'Profitability');
  check('roe', metrics.roe, 'Return on Equity', 'Profitability');
  check('debtToEquity', metrics.debtToEquity, 'Debt-to-Equity', 'Solvency', true);
  check('debtToAssets', metrics.debtToAssets, 'Debt-to-Assets', 'Solvency', true);
  check('interestCoverage', metrics.interestCoverage, 'Interest Coverage', 'Solvency');
  check('assetTurnover', metrics.assetTurnover, 'Asset Turnover', 'Efficiency');

  // Special: Altman Z
  if (metrics.altmanZ !== null) {
    if (metrics.altmanZ < 1.81) {
      flags.push({ key: 'altmanZ', label: 'Altman Z-Score', value: metrics.altmanZ, threshold: 1.81, severity: 'HIGH', category: 'Bankruptcy Risk', lowBetter: false });
    } else if (metrics.altmanZ < 2.99) {
      flags.push({ key: 'altmanZ', label: 'Altman Z-Score', value: metrics.altmanZ, threshold: 2.99, severity: 'MEDIUM', category: 'Bankruptcy Risk', lowBetter: false });
    } else {
      flags.push({ key: 'altmanZ', label: 'Altman Z-Score', value: metrics.altmanZ, threshold: 2.99, severity: 'STRENGTH', category: 'Bankruptcy Risk', lowBetter: false });
    }
  }

  return flags;
}

export function calculateHealthScore(flags: RiskFlag[], hasSufficientData: boolean = true): number | null {
  if (!hasSufficientData) return null;
  if (!flags.length) return 50;
  const weights: Record<string, number> = { HIGH: -15, MEDIUM: -5, STRENGTH: +8 };
  const base = 50;
  const delta = flags.reduce((sum, f) => sum + (weights[f.severity] || 0), 0);
  return Math.max(0, Math.min(100, base + delta));
}

export function processDataset(
  rawRows: MappedDataRow[],
  mapping: Record<string, string>,
  industryKey: string
): FinancialMetrics[] {
  const byCompany: Record<string, MappedDataRow[]> = {};
  rawRows.forEach((r) => {
    const key = r.company || 'Unknown';
    if (!byCompany[key]) byCompany[key] = [];
    byCompany[key].push(r);
  });

  const allMetrics: FinancialMetrics[] = [];
  Object.entries(byCompany).forEach(([company, rows]) => {
    rows.sort((a, b) => (a.period || 0) - (b.period || 0));
    rows.forEach((row, i) => {
      const prev = i > 0 ? rows[i - 1] : null;
      const m = calculateMetrics(row, prev);
      m.company = company;
      const flags = analyzeRisks(m, industryKey);
      m.riskFlags = flags;
      const requiredFields = ['revenue', 'totalAssets', 'netIncome', 'shareholdersEquity'];
      const mappedCount = requiredFields.filter(f => row[f as keyof MappedDataRow] !== undefined && row[f as keyof MappedDataRow] !== null && row[f as keyof MappedDataRow] !== '').length;
      m.healthScore = calculateHealthScore(flags, mappedCount >= 3);
      allMetrics.push(m);
    });
  });

  return allMetrics;
}

// Add memoization for expensive calculations
const metricsCache = new Map<string, FinancialMetrics>()

export function calculateMetricsWithCache(row: MappedDataRow, prevRow: MappedDataRow | null = null): FinancialMetrics {
  const cacheKey = `${row.company}-${row.period}`
  if (metricsCache.has(cacheKey)) {
    return metricsCache.get(cacheKey)!
  }
  const metrics = calculateMetrics(row, prevRow)
  metricsCache.set(cacheKey, metrics)

  // Limit cache size
  if (metricsCache.size > 1000) {
    const firstKey = metricsCache.keys().next().value
    if (firstKey) metricsCache.delete(firstKey)
  }

  return metrics
}

export function clearMetricsCache(): void {
  metricsCache.clear()
}

// Batch process for better performance
export function processDatasetBatch(
  rawRows: MappedDataRow[],
  mapping: Record<string, string>,
  industryKey: string,
  batchSize = 100
): FinancialMetrics[] {
  // We skip applyMapping here because rawRows are already mapped in useFinancialData
  const byCompany: Record<string, MappedDataRow[]> = {}

  rawRows.forEach((r) => {
    const key = r.company || 'Unknown'
    if (!byCompany[key]) byCompany[key] = []
    byCompany[key].push(r)
  })

  const allMetrics: FinancialMetrics[] = []

  Object.entries(byCompany).forEach(([company, rows]) => {
    rows.sort((a, b) => (a.period || 0) - (b.period || 0))

    // Process in batches to avoid blocking
    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize)
      batch.forEach((row, batchIndex) => {
        const actualIndex = i + batchIndex
        const prev = actualIndex > 0 ? rows[actualIndex - 1] : null
        const m = calculateMetricsWithCache(row, prev)
        m.company = company
        const flags = analyzeRisks(m, industryKey)
        m.riskFlags = flags
        
        const requiredFields = ['revenue', 'totalAssets', 'netIncome', 'shareholdersEquity'];
        const mappedCount = requiredFields.filter(f => row[f as keyof MappedDataRow] !== undefined && row[f as keyof MappedDataRow] !== null && row[f as keyof MappedDataRow] !== '').length;
        
        m.healthScore = calculateHealthScore(flags, mappedCount >= 3)
        allMetrics.push(m)
      })
    }
  })

  return allMetrics
}

export function calculateCAGR(values: (number | null)[], periods: number): number | null {
  if (values.length < 2 || periods <= 0) return null;
  const first = values.find(v => v !== null && v !== 0);
  const last = values.slice().reverse().find(v => v !== null && v !== 0);
  if (first === null || first === 0 || last === null || last === 0) return null;
  return Math.pow(last / first, 1 / periods) - 1;
}

export function calculateGrowthMetrics(metrics: FinancialMetrics[], company: string): GrowthMetrics {
  const companyMetrics = metrics
    .filter(m => m.company === company)
    .sort((a, b) => a.period - b.period);

  const revenues = companyMetrics.map(m => m.revenue);
  const netIncomes = companyMetrics.map(m => m.netIncome);
  const assets = companyMetrics.map(m => m.totalAssets);

  const periods = companyMetrics.length - 1;

  return {
    revenueCAGR: calculateCAGR(revenues, periods),
    netIncomeCAGR: calculateCAGR(netIncomes, periods),
    assetCAGR: calculateCAGR(assets, periods),
    avgGrossMargin: companyMetrics.reduce((s, m) => s + (m.grossMargin || 0), 0) / companyMetrics.length,
    avgOperatingMargin: companyMetrics.reduce((s, m) => s + (m.operatingMargin || 0), 0) / companyMetrics.length,
    avgNetMargin: companyMetrics.reduce((s, m) => s + (m.netMargin || 0), 0) / companyMetrics.length,
  };
}

export interface GrowthMetrics {
  revenueCAGR: number | null;
  netIncomeCAGR: number | null;
  assetCAGR: number | null;
  avgGrossMargin: number;
  avgOperatingMargin: number;
  avgNetMargin: number;
}
