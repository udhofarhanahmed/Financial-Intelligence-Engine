export function safeDiv(a: number | null | undefined, b: number | null | undefined, fallback: number | null = null): number | null {
  if (!b || b === 0 || a === null || a === undefined || isNaN(a) || isNaN(b)) return fallback;
  return a / b;
}

export const fmt = {
  pct: (v: number | null): string => (v == null ? '—' : `${(v * 100).toFixed(1)}%`),
  ratio: (v: number | null): string => (v == null ? '—' : v.toFixed(2)),
  num: (v: number | null): string => (v == null ? '—' : v.toLocaleString(undefined, { maximumFractionDigits: 0 })),
  money: (v: number | null): string => {
    if (v == null) return '—';
    const absV = Math.abs(v);
    if (absV >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
    if (absV >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
    return `${(v / 1e3).toFixed(1)}K`;
  },
  score: (v: number | null): string => (v == null ? '—' : v.toFixed(0)),
  auto: (v: number | null, key: string): string => {
    if (v == null) return '—';
    const pctKeys = ['grossMargin', 'operatingMargin', 'netMargin', 'roa', 'roe', 'ebitdaMargin', 'revenueGrowth', 'netIncomeGrowth', 'assetGrowth'];
    const moneyKeys = ['workingCapital', 'netDebt', 'freeCashFlow', 'revenue', 'netIncome', 'totalAssets', 'shareholdersEquity', 'totalDebt', 'cash'];
    if (pctKeys.includes(key)) return fmt.pct(v);
    if (moneyKeys.includes(key)) return fmt.money(v);
    if (key === 'healthScore') return `${v.toFixed(0)}/100`;
    return fmt.ratio(v);
  },
};
