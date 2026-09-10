import { MappedDataRow, FinancialMetrics, RiskFlag, MetricWeights } from '../types';
import { INDUSTRIES } from '../constants/industries';
import { safeDiv } from './formatting';
import { calculateAltmanZ } from './altman';
import { validateAccountingEquations } from './accounting';
import { computeCategoryScores } from './scoring';
import { buildAuditTrail } from './provenance';

export function calculateMetrics(
  row: MappedDataRow,
  prevRow: MappedDataRow | null = null,
  industryKey: string = 'default',
  customWeights?: Partial<MetricWeights>
): FinancialMetrics {
  const r = row;
  
  // Gross profit: only calculate if both revenue and COGS are known, or if provided directly
  const grossProfit = r.grossProfit !== undefined && r.grossProfit !== null
    ? r.grossProfit
    : (r.revenue !== undefined && r.revenue !== null && r.cogs !== undefined && r.cogs !== null
        ? r.revenue - r.cogs
        : null);

  const ebit = r.operatingIncome ?? null;
  const ebitda = (r.operatingIncome !== undefined && r.operatingIncome !== null &&
                  r.depreciationAmortization !== undefined && r.depreciationAmortization !== null)
    ? r.operatingIncome + r.depreciationAmortization
    : null;

  // Use average balances for ROA, ROE and Asset Turnover when prior period exists
  const avgAssets = (prevRow?.totalAssets != null && r.totalAssets != null)
    ? (prevRow.totalAssets + r.totalAssets) / 2
    : (r.totalAssets ?? null);

  const avgEquity = (prevRow?.shareholdersEquity != null && r.shareholdersEquity != null)
    ? (prevRow.shareholdersEquity + r.shareholdersEquity) / 2
    : (r.shareholdersEquity ?? null);

  // Net Working Capital: strictly requires both current assets and current liabilities
  const workingCapital = (r.currentAssets != null && r.currentLiabilities != null)
    ? r.currentAssets - r.currentLiabilities
    : null;

  // Free Cash Flow: requires operating cash flow, subtracts capex if provided
  const freeCashFlow = r.operatingCashFlow != null
    ? (r.capex != null ? r.operatingCashFlow - r.capex : r.operatingCashFlow)
    : null;

  // Net Debt: requires totalDebt, subtracts cash if present
  const netDebt = r.totalDebt != null
    ? (r.cash != null ? r.totalDebt - r.cash : r.totalDebt)
    : null;

  // Quick ratio: excludes inventory from current assets
  const quickRatio = (r.currentAssets != null && r.currentLiabilities != null)
    ? safeDiv(r.currentAssets - (r.inventory ?? 0), r.currentLiabilities)
    : null;

  // Altman Z calculation via multi-model suite
  const altmanDetails = calculateAltmanZ(r, undefined, industryKey);

  // Accounting validation
  const accountingValidation = validateAccountingEquations(r);

  const metrics: FinancialMetrics = {
    // Identity
    company: r.company ?? 'Unknown',
    period: r.period ?? 0,
    // Raw inputs
    revenue: r.revenue ?? null,
    netIncome: r.netIncome ?? null,
    totalAssets: r.totalAssets ?? null,
    shareholdersEquity: r.shareholdersEquity ?? null,
    totalDebt: r.totalDebt ?? null,
    cash: r.cash ?? null,
    // Liquidity
    currentRatio: safeDiv(r.currentAssets, r.currentLiabilities),
    quickRatio,
    cashRatio: safeDiv(r.cash, r.currentLiabilities),
    workingCapital,
    // Profitability
    grossMargin: safeDiv(grossProfit, r.revenue),
    operatingMargin: safeDiv(r.operatingIncome, r.revenue),
    netMargin: safeDiv(r.netIncome, r.revenue),
    roa: safeDiv(r.netIncome, avgAssets),
    roe: safeDiv(r.netIncome, avgEquity),
    ebitdaMargin: safeDiv(ebitda, r.revenue),
    // Leverage & Solvency
    debtToEquity: safeDiv(r.totalDebt, r.shareholdersEquity),
    debtToAssets: safeDiv(r.totalDebt, r.totalAssets),
    interestCoverage: safeDiv(ebit, r.interestExpense),
    netDebt,
    // Efficiency
    assetTurnover: safeDiv(r.revenue, avgAssets),
    inventoryTurnover: (r.inventory != null && r.inventory > 0 && r.cogs != null)
      ? safeDiv(r.cogs, r.inventory)
      : null,
    receivablesTurnover: (r.accountsReceivable != null && r.accountsReceivable > 0 && r.revenue != null)
      ? safeDiv(r.revenue, r.accountsReceivable)
      : null,
    // DuPont
    equityMultiplier: safeDiv(r.totalAssets, r.shareholdersEquity),
    // Altman Z-Score components (strictly without manufactured values)
    _wc_ta: altmanDetails.components.find((c) => c.code === 'X1')?.factorValue ?? null,
    _re_ta: altmanDetails.components.find((c) => c.code === 'X2')?.factorValue ?? null,
    _ebit_ta: altmanDetails.components.find((c) => c.code === 'X3')?.factorValue ?? null,
    _mve_tl: altmanDetails.components.find((c) => c.code === 'X4')?.factorValue ?? null,
    _s_ta: altmanDetails.components.find((c) => c.code === 'X5')?.factorValue ?? null,
    altmanZ: altmanDetails.score,
    altmanDetails,
    // Free Cash Flow
    freeCashFlow,
    // Placeholders
    dupontNetMargin: null,
    dupontAssetTurnover: null,
    dupontEquityMultiplier: null,
    dupontROE: null,
    revenueGrowth: null,
    netIncomeGrowth: null,
    assetGrowth: null,
    riskFlags: [],
    healthScore: null,
    accountingValidation,
  };

  // DuPont ROE decomposition: Net Margin * Asset Turnover * Equity Multiplier
  metrics.dupontNetMargin = metrics.netMargin;
  metrics.dupontAssetTurnover = metrics.assetTurnover;
  metrics.dupontEquityMultiplier = metrics.equityMultiplier;
  if (metrics.netMargin !== null && metrics.assetTurnover !== null && metrics.equityMultiplier !== null) {
    metrics.dupontROE = metrics.netMargin * metrics.assetTurnover * metrics.equityMultiplier;
  }

  // Growth (strictly null if baseline is missing)
  if (prevRow) {
    if (r.revenue != null && prevRow.revenue != null) {
      metrics.revenueGrowth = safeDiv(r.revenue - prevRow.revenue, prevRow.revenue);
    }
    if (r.netIncome != null && prevRow.netIncome != null && prevRow.netIncome !== 0) {
      metrics.netIncomeGrowth = safeDiv(r.netIncome - prevRow.netIncome, Math.abs(prevRow.netIncome));
    }
    if (r.totalAssets != null && prevRow.totalAssets != null) {
      metrics.assetGrowth = safeDiv(r.totalAssets - prevRow.totalAssets, prevRow.totalAssets);
    }
  }

  // Risk flags & Category-based Health Score
  metrics.riskFlags = analyzeRisks(metrics, industryKey);
  const healthDetails = computeCategoryScores(metrics, customWeights);
  metrics.healthDetails = healthDetails;
  metrics.healthScore = healthDetails.overall;

  // Calculation Audit Trail
  metrics.auditTrail = buildAuditTrail(r, metrics);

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

  // Special: Altman Z model zone
  if (metrics.altmanDetails && metrics.altmanDetails.score !== null) {
    const { score, zone, modelName } = metrics.altmanDetails;
    if (zone === 'DISTRESS') {
      flags.push({
        key: 'altmanZ',
        label: `${modelName} (Distress)`,
        value: score,
        threshold: 1.81,
        severity: 'HIGH',
        category: 'Insolvency Risk',
        lowBetter: false,
      });
    } else if (zone === 'GREY') {
      flags.push({
        key: 'altmanZ',
        label: `${modelName} (Caution)`,
        value: score,
        threshold: 2.99,
        severity: 'MEDIUM',
        category: 'Insolvency Risk',
        lowBetter: false,
      });
    } else if (zone === 'SAFE') {
      flags.push({
        key: 'altmanZ',
        label: `${modelName} (Safe)`,
        value: score,
        threshold: 2.99,
        severity: 'STRENGTH',
        category: 'Insolvency Risk',
        lowBetter: false,
      });
    }
  }

  // Accounting Imbalance Flag
  if (metrics.accountingValidation && metrics.accountingValidation.balanceSheetBalanced === false) {
    flags.push({
      key: 'balanceSheetImbalance',
      label: 'Balance Sheet Discrepancy',
      value: metrics.accountingValidation.balanceSheetDiscrepancy,
      threshold: 0,
      severity: 'HIGH',
      category: 'Data Integrity',
      lowBetter: true,
    });
  }

  return flags;
}

export function processDataset(
  rawRows: MappedDataRow[],
  mapping: Record<string, string>,
  industryKey: string,
  weights?: Partial<MetricWeights>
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
      const m = calculateMetrics(row, prev, industryKey, weights);
      m.company = company;
      allMetrics.push(m);
    });
  });

  return allMetrics;
}

export function processDatasetBatch(
  rawRows: MappedDataRow[],
  mapping: Record<string, string>,
  industryKey: string,
  batchSize = 100,
  weights?: Partial<MetricWeights>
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

    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize);
      batch.forEach((row, batchIndex) => {
        const actualIndex = i + batchIndex;
        const prev = actualIndex > 0 ? rows[actualIndex - 1] : null;
        const m = calculateMetrics(row, prev, industryKey, weights);
        m.company = company;
        allMetrics.push(m);
      });
    }
  });

  return allMetrics;
}

export function calculateCAGR(values: (number | null)[], periods: number): number | null {
  if (values.length < 2 || periods <= 0) return null;
  const first = values.find((v) => v !== null && v !== 0);
  const last = values.slice().reverse().find((v) => v !== null && v !== 0);
  if (first === null || first === undefined || first === 0 || last === null || last === undefined || last === 0) {
    return null;
  }
  return Math.pow(last / first, 1 / periods) - 1;
}

export function calculateGrowthMetrics(metrics: FinancialMetrics[], company: string): GrowthMetrics {
  const companyMetrics = metrics
    .filter((m) => m.company === company)
    .sort((a, b) => a.period - b.period);

  const revenues = companyMetrics.map((m) => m.revenue);
  const netIncomes = companyMetrics.map((m) => m.netIncome);
  const assets = companyMetrics.map((m) => m.totalAssets);

  const periods = companyMetrics.length - 1;

  const validGM = companyMetrics.map((m) => m.grossMargin).filter((v): v is number => v !== null);
  const validOM = companyMetrics.map((m) => m.operatingMargin).filter((v): v is number => v !== null);
  const validNM = companyMetrics.map((m) => m.netMargin).filter((v): v is number => v !== null);

  return {
    revenueCAGR: calculateCAGR(revenues, periods),
    netIncomeCAGR: calculateCAGR(netIncomes, periods),
    assetCAGR: calculateCAGR(assets, periods),
    avgGrossMargin: validGM.length ? validGM.reduce((s, m) => s + m, 0) / validGM.length : 0,
    avgOperatingMargin: validOM.length ? validOM.reduce((s, m) => s + m, 0) / validOM.length : 0,
    avgNetMargin: validNM.length ? validNM.reduce((s, m) => s + m, 0) / validNM.length : 0,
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
