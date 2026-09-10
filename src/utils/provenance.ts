import { MappedDataRow, FinancialMetrics, CalculationAudit } from '../types';
import { fmt } from './formatting';

export function buildAuditTrail(
  row: MappedDataRow,
  m: FinancialMetrics
): Record<string, CalculationAudit> {
  const audit: Record<string, CalculationAudit> = {};

  // Current Ratio
  audit.currentRatio = {
    metricKey: 'currentRatio',
    metricLabel: 'Current Ratio',
    category: 'Liquidity',
    status: m.currentRatio != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.currentRatio,
    formattedValue: fmt.ratio(m.currentRatio),
    formula: 'Current Assets ÷ Current Liabilities',
    inputs: [
      {
        name: 'Current Assets',
        rawKey: 'currentAssets',
        value: row.currentAssets ?? null,
        formatted: fmt.money(row.currentAssets ?? null),
        source: 'Reported Value',
      },
      {
        name: 'Current Liabilities',
        rawKey: 'currentLiabilities',
        value: row.currentLiabilities ?? null,
        formatted: fmt.money(row.currentLiabilities ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.currentRatio != null
        ? `${fmt.money(row.currentAssets ?? null)} ÷ ${fmt.money(row.currentLiabilities ?? null)} = ${fmt.ratio(m.currentRatio)}x. Standard threshold for healthy working liquidity is ≥ 1.5x.`
        : 'Unavailable: Current Assets and Current Liabilities are both required to compute Current Ratio.',
  };

  // Quick Ratio
  const hasCaCl = row.currentAssets != null && row.currentLiabilities != null;
  audit.quickRatio = {
    metricKey: 'quickRatio',
    metricLabel: 'Quick Ratio (Acid-Test)',
    category: 'Liquidity',
    status: m.quickRatio != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.quickRatio,
    formattedValue: fmt.ratio(m.quickRatio),
    formula: '(Current Assets - Inventory) ÷ Current Liabilities',
    inputs: [
      {
        name: 'Current Assets',
        rawKey: 'currentAssets',
        value: row.currentAssets ?? null,
        formatted: fmt.money(row.currentAssets ?? null),
        source: 'Reported Value',
      },
      {
        name: 'Inventory',
        rawKey: 'inventory',
        value: row.inventory ?? null,
        formatted: fmt.money(row.inventory ?? null),
        source: 'Reported Value',
      },
      {
        name: 'Current Liabilities',
        rawKey: 'currentLiabilities',
        value: row.currentLiabilities ?? null,
        formatted: fmt.money(row.currentLiabilities ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.quickRatio != null
        ? `(${fmt.money(row.currentAssets ?? null)} - ${fmt.money(row.inventory ?? 0)}) ÷ ${fmt.money(row.currentLiabilities ?? null)} = ${fmt.ratio(m.quickRatio)}x. Excludes illiquid inventory.`
        : 'Unavailable: Requires Current Assets and Current Liabilities.',
  };

  // Working Capital
  audit.workingCapital = {
    metricKey: 'workingCapital',
    metricLabel: 'Net Working Capital',
    category: 'Liquidity',
    status: m.workingCapital != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.workingCapital,
    formattedValue: fmt.money(m.workingCapital),
    formula: 'Current Assets - Current Liabilities',
    inputs: [
      {
        name: 'Current Assets',
        rawKey: 'currentAssets',
        value: row.currentAssets ?? null,
        formatted: fmt.money(row.currentAssets ?? null),
        source: 'Reported Value',
      },
      {
        name: 'Current Liabilities',
        rawKey: 'currentLiabilities',
        value: row.currentLiabilities ?? null,
        formatted: fmt.money(row.currentLiabilities ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.workingCapital != null
        ? `${fmt.money(row.currentAssets ?? null)} - ${fmt.money(row.currentLiabilities ?? null)} = ${fmt.money(m.workingCapital)}. Positive net working capital indicates short-term obligations are covered.`
        : 'Unavailable: Both Current Assets and Current Liabilities must be reported.',
  };

  // Gross Margin
  const isGpReported = row.grossProfit != null;
  audit.grossMargin = {
    metricKey: 'grossMargin',
    metricLabel: 'Gross Margin',
    category: 'Profitability',
    status: m.grossMargin != null ? (isGpReported ? 'REPORTED' : 'DERIVED') : 'UNAVAILABLE',
    finalValue: m.grossMargin,
    formattedValue: fmt.pct(m.grossMargin),
    formula: 'Gross Profit ÷ Revenue',
    inputs: [
      {
        name: 'Gross Profit',
        rawKey: 'grossProfit',
        value: row.grossProfit ?? (row.revenue != null && row.cogs != null ? row.revenue - row.cogs : null),
        formatted: fmt.money(row.grossProfit ?? (row.revenue != null && row.cogs != null ? row.revenue - row.cogs : null)),
        source: isGpReported ? 'Reported Value' : 'Derived Metric',
      },
      {
        name: 'Revenue',
        rawKey: 'revenue',
        value: row.revenue ?? null,
        formatted: fmt.money(row.revenue ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.grossMargin != null
        ? `Measures the percentage of revenue retained after incurring direct costs of goods or services sold (${fmt.pct(m.grossMargin)}).`
        : 'Unavailable: Requires Revenue and either Gross Profit or Cost of Goods Sold (COGS).',
  };

  // Operating Margin
  audit.operatingMargin = {
    metricKey: 'operatingMargin',
    metricLabel: 'Operating Margin',
    category: 'Profitability',
    status: m.operatingMargin != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.operatingMargin,
    formattedValue: fmt.pct(m.operatingMargin),
    formula: 'Operating Income (EBIT) ÷ Revenue',
    inputs: [
      {
        name: 'Operating Income',
        rawKey: 'operatingIncome',
        value: row.operatingIncome ?? null,
        formatted: fmt.money(row.operatingIncome ?? null),
        source: 'Reported Value',
      },
      {
        name: 'Revenue',
        rawKey: 'revenue',
        value: row.revenue ?? null,
        formatted: fmt.money(row.revenue ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.operatingMargin != null
        ? `${fmt.money(row.operatingIncome ?? null)} ÷ ${fmt.money(row.revenue ?? null)} = ${fmt.pct(m.operatingMargin)}. Reflects core operations profitability prior to interest and taxes.`
        : 'Unavailable: Operating Income and Revenue are both required.',
  };

  // Net Margin
  audit.netMargin = {
    metricKey: 'netMargin',
    metricLabel: 'Net Profit Margin',
    category: 'Profitability',
    status: m.netMargin != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.netMargin,
    formattedValue: fmt.pct(m.netMargin),
    formula: 'Net Income ÷ Revenue',
    inputs: [
      {
        name: 'Net Income',
        rawKey: 'netIncome',
        value: row.netIncome ?? null,
        formatted: fmt.money(row.netIncome ?? null),
        source: 'Reported Value',
      },
      {
        name: 'Revenue',
        rawKey: 'revenue',
        value: row.revenue ?? null,
        formatted: fmt.money(row.revenue ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.netMargin != null
        ? `${fmt.money(row.netIncome ?? null)} ÷ ${fmt.money(row.revenue ?? null)} = ${fmt.pct(m.netMargin)}. Bottom-line profit percentage after all operating and non-operating expenses.`
        : 'Unavailable: Net Income and Revenue are both required.',
  };

  // ROE
  audit.roe = {
    metricKey: 'roe',
    metricLabel: 'Return on Equity (ROE)',
    category: 'Profitability',
    status: m.roe != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.roe,
    formattedValue: fmt.pct(m.roe),
    formula: "Net Income ÷ Shareholders' Equity",
    inputs: [
      {
        name: 'Net Income',
        rawKey: 'netIncome',
        value: row.netIncome ?? null,
        formatted: fmt.money(row.netIncome ?? null),
        source: 'Reported Value',
      },
      {
        name: "Shareholders' Equity",
        rawKey: 'shareholdersEquity',
        value: row.shareholdersEquity ?? null,
        formatted: fmt.money(row.shareholdersEquity ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.roe != null
        ? `${fmt.money(row.netIncome ?? null)} ÷ ${fmt.money(row.shareholdersEquity ?? null)} = ${fmt.pct(m.roe)}. Profit generated relative to net equity capital.`
        : "Unavailable: Net Income and Shareholders' Equity are required.",
  };

  // ROA
  audit.roa = {
    metricKey: 'roa',
    metricLabel: 'Return on Assets (ROA)',
    category: 'Profitability',
    status: m.roa != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.roa,
    formattedValue: fmt.pct(m.roa),
    formula: 'Net Income ÷ Total Assets',
    inputs: [
      {
        name: 'Net Income',
        rawKey: 'netIncome',
        value: row.netIncome ?? null,
        formatted: fmt.money(row.netIncome ?? null),
        source: 'Reported Value',
      },
      {
        name: 'Total Assets',
        rawKey: 'totalAssets',
        value: row.totalAssets ?? null,
        formatted: fmt.money(row.totalAssets ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.roa != null
        ? `${fmt.money(row.netIncome ?? null)} ÷ ${fmt.money(row.totalAssets ?? null)} = ${fmt.pct(m.roa)}. Measures capital efficiency across the entire asset base.`
        : 'Unavailable: Net Income and Total Assets are required.',
  };

  // Debt to Equity
  audit.debtToEquity = {
    metricKey: 'debtToEquity',
    metricLabel: 'Debt-to-Equity',
    category: 'Solvency',
    status: m.debtToEquity != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.debtToEquity,
    formattedValue: fmt.ratio(m.debtToEquity),
    formula: "Total Debt ÷ Shareholders' Equity",
    inputs: [
      {
        name: 'Total Debt',
        rawKey: 'totalDebt',
        value: row.totalDebt ?? null,
        formatted: fmt.money(row.totalDebt ?? null),
        source: 'Reported Value',
      },
      {
        name: "Shareholders' Equity",
        rawKey: 'shareholdersEquity',
        value: row.shareholdersEquity ?? null,
        formatted: fmt.money(row.shareholdersEquity ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.debtToEquity != null
        ? `${fmt.money(row.totalDebt ?? null)} ÷ ${fmt.money(row.shareholdersEquity ?? null)} = ${fmt.ratio(m.debtToEquity)}x. Financial gearing ratio.`
        : "Unavailable: Total Debt and Shareholders' Equity are required.",
  };

  // Interest Coverage
  audit.interestCoverage = {
    metricKey: 'interestCoverage',
    metricLabel: 'Interest Coverage Ratio',
    category: 'Solvency',
    status: m.interestCoverage != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.interestCoverage,
    formattedValue: fmt.ratio(m.interestCoverage),
    formula: 'Operating Income (EBIT) ÷ Interest Expense',
    inputs: [
      {
        name: 'Operating Income (EBIT)',
        rawKey: 'operatingIncome',
        value: row.operatingIncome ?? null,
        formatted: fmt.money(row.operatingIncome ?? null),
        source: 'Reported Value',
      },
      {
        name: 'Interest Expense',
        rawKey: 'interestExpense',
        value: row.interestExpense ?? null,
        formatted: fmt.money(row.interestExpense ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.interestCoverage != null
        ? `${fmt.money(row.operatingIncome ?? null)} ÷ ${fmt.money(row.interestExpense ?? null)} = ${fmt.ratio(m.interestCoverage)}x coverage.`
        : 'Unavailable: Operating Income and Interest Expense must both be reported.',
  };

  // Asset Turnover
  audit.assetTurnover = {
    metricKey: 'assetTurnover',
    metricLabel: 'Asset Turnover',
    category: 'Efficiency',
    status: m.assetTurnover != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.assetTurnover,
    formattedValue: fmt.ratio(m.assetTurnover),
    formula: 'Revenue ÷ Total Assets',
    inputs: [
      {
        name: 'Revenue',
        rawKey: 'revenue',
        value: row.revenue ?? null,
        formatted: fmt.money(row.revenue ?? null),
        source: 'Reported Value',
      },
      {
        name: 'Total Assets',
        rawKey: 'totalAssets',
        value: row.totalAssets ?? null,
        formatted: fmt.money(row.totalAssets ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.assetTurnover != null
        ? `${fmt.money(row.revenue ?? null)} ÷ ${fmt.money(row.totalAssets ?? null)} = ${fmt.ratio(m.assetTurnover)}x. Dollar of sales generated per dollar of asset investment.`
        : 'Unavailable: Revenue and Total Assets are required.',
  };

  // DuPont ROE
  audit.dupontROE = {
    metricKey: 'dupontROE',
    metricLabel: 'DuPont 3-Way ROE',
    category: 'Profitability',
    status: m.dupontROE != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.dupontROE,
    formattedValue: fmt.pct(m.dupontROE),
    formula: 'Net Profit Margin × Asset Turnover × Equity Multiplier',
    inputs: [
      {
        name: 'Net Margin',
        value: m.netMargin,
        formatted: fmt.pct(m.netMargin),
        source: 'Derived Metric',
      },
      {
        name: 'Asset Turnover',
        value: m.assetTurnover,
        formatted: fmt.ratio(m.assetTurnover),
        source: 'Derived Metric',
      },
      {
        name: 'Equity Multiplier',
        value: m.equityMultiplier,
        formatted: fmt.ratio(m.equityMultiplier),
        source: 'Derived Metric',
      },
    ],
    explanation:
      m.dupontROE != null
        ? `${fmt.pct(m.netMargin)} × ${fmt.ratio(m.assetTurnover)} × ${fmt.ratio(m.equityMultiplier)} = ${fmt.pct(m.dupontROE)}. Decomposes returns into operating margin, asset utilization, and financial leverage.`
        : 'Unavailable: Requires Net Margin, Asset Turnover, and Equity Multiplier.',
  };

  // Free Cash Flow
  audit.freeCashFlow = {
    metricKey: 'freeCashFlow',
    metricLabel: 'Free Cash Flow (FCF)',
    category: 'Cash Flow',
    status: m.freeCashFlow != null ? 'DERIVED' : 'UNAVAILABLE',
    finalValue: m.freeCashFlow,
    formattedValue: fmt.money(m.freeCashFlow),
    formula: 'Operating Cash Flow - Capital Expenditures (CapEx)',
    inputs: [
      {
        name: 'Operating Cash Flow',
        rawKey: 'operatingCashFlow',
        value: row.operatingCashFlow ?? null,
        formatted: fmt.money(row.operatingCashFlow ?? null),
        source: 'Reported Value',
      },
      {
        name: 'CapEx',
        rawKey: 'capex',
        value: row.capex ?? null,
        formatted: fmt.money(row.capex ?? null),
        source: 'Reported Value',
      },
    ],
    explanation:
      m.freeCashFlow != null
        ? `${fmt.money(row.operatingCashFlow ?? null)} - ${fmt.money(row.capex ?? 0)} = ${fmt.money(m.freeCashFlow)}. Discretionary cash generated available for distribution or debt retirement.`
        : 'Unavailable: Operating Cash Flow is required to derive Free Cash Flow.',
  };

  return audit;
}
