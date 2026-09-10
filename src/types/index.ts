export interface UserSettings {
  industry: string;
  theme: 'dark' | 'light' | 'system';
  sidebarOpen: boolean;
  customThresholds: Record<string, IndustryThresholds>;
  weights: MetricWeights;
  currency: string;
  notifications: boolean;
  autoMapColumns: boolean;
  showDemoData: boolean;
}

export interface MetricWeights {
  liquidity: number;
  profitability: number;
  solvency: number;
  efficiency: number;
  growth: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  duration?: number;
}

export interface StorageData {
  settings: UserSettings;
  lastUpload: string | null;
  savedScenarios: SavedScenario[];
  version: string;
}

export interface SavedScenario {
  id: string;
  name: string;
  company: string;
  params: Record<string, number>;
  createdAt: string;
}

export type ParseStatus = 'idle' | 'parsing' | 'complete' | 'error' | 'cancelled';

export interface ParseProgress {
  current: number;
  total: number;
}

export interface DataQualityIssue {
  id: string;
  severity: 'CRITICAL' | 'MEDIUM' | 'WARNING' | 'INFO';
  label: string;
  message: string;
  autoFix: boolean;
  suggestion?: string;
}

export interface ColumnConfidence {
  canonical: string;
  mapped: string | null;
  confidence: number;
  alternatives: string[];
}

export interface MappingReview {
  columns: ColumnConfidence[];
  unmappedHeaders: string[];
  unmappedCanonicals: string[];
}

export interface TemplateConfig {
  type: 'annual' | 'quarterly';
  currency: string;
  includeOptional: boolean;
}

export interface IndustryThresholds {
  currentRatio: [number, number];
  quickRatio: [number, number];
  cashRatio: [number, number];
  grossMargin: [number, number];
  operatingMargin: [number, number];
  netMargin: [number, number];
  roa: [number, number];
  roe: [number, number];
  debtToEquity: [number, number];
  debtToAssets: [number, number];
  interestCoverage: [number, number];
  assetTurnover: [number, number];
  inventoryTurnover: [number, number];
  receivablesTurnover: [number, number];
}

export interface Industry {
  name: string;
  thresholds: IndustryThresholds;
}

export interface RawDataRow {
  [key: string]: string | number | null;
}

export interface MappedDataRow {
  company?: string;
  period?: number;
  revenue?: number;
  cogs?: number;
  grossProfit?: number;
  operatingIncome?: number;
  netIncome?: number;
  totalAssets?: number;
  currentAssets?: number;
  inventory?: number;
  cash?: number;
  accountsReceivable?: number;
  totalLiabilities?: number;
  currentLiabilities?: number;
  totalDebt?: number;
  shareholdersEquity?: number;
  marketCap?: number;
  retainedEarnings?: number;
  interestExpense?: number;
  operatingCashFlow?: number;
  capex?: number;
  operatingExpenses?: number;
  depreciationAmortization?: number;
  taxExpense?: number;
}

export interface AltmanComponent {
  name: string;
  code: string;
  factorValue: number | null;
  coefficient: number;
  weightedValue: number | null;
  formula: string;
  description: string;
}

export interface AltmanZResult {
  score: number | null;
  model: 'original' | 'z_prime' | 'z_double_prime';
  modelName: string;
  zone: 'SAFE' | 'GREY' | 'DISTRESS' | 'UNAVAILABLE';
  zoneLabel: string;
  applicability: string;
  warning?: string;
  components: AltmanComponent[];
}

export interface AccountingValidation {
  balanceSheetBalanced: boolean | null;
  balanceSheetDiscrepancy: number | null;
  balanceSheetDiscrepancyPct: number | null;
  grossProfitReconciled: boolean | null;
  grossProfitDiscrepancy: number | null;
  operatingIncomeReconciled: boolean | null;
  operatingIncomeDiscrepancy: number | null;
  netIncomeReconciled: boolean | null;
  netIncomeDiscrepancy: number | null;
  notes: string[];
}

export interface HealthCategoryScores {
  liquidity: number | null;
  profitability: number | null;
  solvency: number | null;
  efficiency: number | null;
  growth: number | null;
  overall: number | null;
  rating: 'Excellent' | 'Strong' | 'Fair' | 'Weak' | 'Critical' | 'Insufficient Data';
  ratingColor: string;
  dataCompleteness: number; // 0 - 100%
  strengths: string[];
  weaknesses: string[];
  whySummary: string;
}

export interface CalculationInput {
  name: string;
  rawKey?: string;
  value: number | null;
  formatted: string;
  source: 'Reported Value' | 'Derived Metric' | 'Constant';
}

export interface CalculationAudit {
  metricKey: string;
  metricLabel: string;
  category: string;
  status: 'REPORTED' | 'DERIVED' | 'UNAVAILABLE';
  finalValue: number | null;
  formattedValue: string;
  formula: string;
  inputs: CalculationInput[];
  explanation: string;
  notes?: string;
}

export interface SavedProject {
  id: string;
  name: string;
  updatedAt: string;
  createdAt: string;
  companyCount: number;
  companies: string[];
  periodCount: number;
  industry: string;
  rawData: RawDataRow[];
  mapping: ColumnMapping;
  notes?: string;
}

export interface FinancialMetrics {
  company: string;
  period: number;
  revenue: number | null;
  netIncome: number | null;
  totalAssets: number | null;
  shareholdersEquity: number | null;
  totalDebt: number | null;
  cash: number | null;
  currentRatio: number | null;
  quickRatio: number | null;
  cashRatio: number | null;
  workingCapital: number | null;
  grossMargin: number | null;
  operatingMargin: number | null;
  netMargin: number | null;
  roa: number | null;
  roe: number | null;
  ebitdaMargin: number | null;
  debtToEquity: number | null;
  debtToAssets: number | null;
  interestCoverage: number | null;
  netDebt: number | null;
  assetTurnover: number | null;
  inventoryTurnover: number | null;
  receivablesTurnover: number | null;
  equityMultiplier: number | null;
  _wc_ta: number | null;
  _re_ta: number | null;
  _ebit_ta: number | null;
  _mve_tl: number | null;
  _s_ta: number | null;
  altmanZ: number | null;
  altmanDetails?: AltmanZResult;
  dupontNetMargin: number | null;
  dupontAssetTurnover: number | null;
  dupontEquityMultiplier: number | null;
  dupontROE: number | null;
  revenueGrowth: number | null;
  netIncomeGrowth: number | null;
  assetGrowth: number | null;
  freeCashFlow: number | null;
  riskFlags: RiskFlag[];
  healthScore: number | null;
  healthDetails?: HealthCategoryScores;
  accountingValidation?: AccountingValidation;
  auditTrail?: Record<string, CalculationAudit>;
}

export interface RiskFlag {
  key: string;
  label: string;
  value: number | null;
  threshold: number;
  severity: 'HIGH' | 'MEDIUM' | 'STRENGTH';
  category: string;
  lowBetter: boolean;
}

export interface MetricDefinition {
  key: string;
  label: string;
  cat: string;
  formula: string;
  good?: string;
  warn?: string;
  bad?: string;
}

export interface ColumnMapping {
  [canonical: string]: string;
}
