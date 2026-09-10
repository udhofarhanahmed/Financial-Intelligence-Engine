import { FinancialMetrics, HealthCategoryScores, MetricWeights } from '../types';

const DEFAULT_WEIGHTS: MetricWeights = {
  liquidity: 20,
  profitability: 25,
  solvency: 25,
  efficiency: 15,
  growth: 15,
};

function clamp(val: number, min: number = 0, max: number = 100): number {
  return Math.max(min, Math.min(max, val));
}

export function computeCategoryScores(
  m: FinancialMetrics,
  customWeights?: Partial<MetricWeights>
): HealthCategoryScores {
  const weights: MetricWeights = {
    liquidity: customWeights?.liquidity ?? DEFAULT_WEIGHTS.liquidity,
    profitability: customWeights?.profitability ?? DEFAULT_WEIGHTS.profitability,
    solvency: customWeights?.solvency ?? DEFAULT_WEIGHTS.solvency,
    efficiency: customWeights?.efficiency ?? DEFAULT_WEIGHTS.efficiency,
    growth: customWeights?.growth ?? DEFAULT_WEIGHTS.growth,
  };

  const strengths: string[] = [];
  const weaknesses: string[] = [];

  // 1. Liquidity (0 - 100)
  // Evaluates Current Ratio (target ~1.5 - 2.5), Quick Ratio (~1.0 - 1.5), Cash Ratio (~0.2+)
  let liquidityScore: number | null = null;
  const liqItems: number[] = [];
  if (m.currentRatio != null) {
    if (m.currentRatio >= 2.0) liqItems.push(95);
    else if (m.currentRatio >= 1.5) liqItems.push(85);
    else if (m.currentRatio >= 1.1) liqItems.push(70);
    else if (m.currentRatio >= 0.8) liqItems.push(45);
    else liqItems.push(20);
  }
  if (m.quickRatio != null) {
    if (m.quickRatio >= 1.2) liqItems.push(95);
    else if (m.quickRatio >= 1.0) liqItems.push(85);
    else if (m.quickRatio >= 0.7) liqItems.push(65);
    else if (m.quickRatio >= 0.5) liqItems.push(40);
    else liqItems.push(15);
  }
  if (m.cashRatio != null) {
    if (m.cashRatio >= 0.4) liqItems.push(90);
    else if (m.cashRatio >= 0.2) liqItems.push(75);
    else if (m.cashRatio >= 0.1) liqItems.push(55);
    else liqItems.push(35);
  }
  if (liqItems.length > 0) {
    liquidityScore = Math.round(liqItems.reduce((a, b) => a + b, 0) / liqItems.length);
    if (liquidityScore >= 75) strengths.push(`Solid short-term liquidity buffer (Score ${liquidityScore})`);
    else if (liquidityScore < 50) weaknesses.push(`Tight liquidity; obligations may strain cash (Score ${liquidityScore})`);
  }

  // 2. Profitability (0 - 100)
  // Evaluates Net Margin, Operating Margin, ROE, ROA
  let profitabilityScore: number | null = null;
  const profItems: number[] = [];
  if (m.operatingMargin != null) {
    if (m.operatingMargin >= 0.20) profItems.push(95);
    else if (m.operatingMargin >= 0.12) profItems.push(85);
    else if (m.operatingMargin >= 0.05) profItems.push(70);
    else if (m.operatingMargin > 0) profItems.push(50);
    else profItems.push(15);
  }
  if (m.netMargin != null) {
    if (m.netMargin >= 0.15) profItems.push(95);
    else if (m.netMargin >= 0.08) profItems.push(80);
    else if (m.netMargin >= 0.03) profItems.push(65);
    else if (m.netMargin > 0) profItems.push(50);
    else profItems.push(10);
  }
  if (m.roe != null) {
    if (m.roe >= 0.20) profItems.push(95);
    else if (m.roe >= 0.12) profItems.push(80);
    else if (m.roe >= 0.06) profItems.push(65);
    else if (m.roe > 0) profItems.push(45);
    else profItems.push(10);
  }
  if (m.roa != null) {
    if (m.roa >= 0.10) profItems.push(95);
    else if (m.roa >= 0.06) profItems.push(80);
    else if (m.roa >= 0.02) profItems.push(60);
    else if (m.roa > 0) profItems.push(45);
    else profItems.push(10);
  }
  if (profItems.length > 0) {
    profitabilityScore = Math.round(profItems.reduce((a, b) => a + b, 0) / profItems.length);
    if (profitabilityScore >= 75) strengths.push(`Strong margins and capital return metrics (Score ${profitabilityScore})`);
    else if (profitabilityScore < 50) weaknesses.push(`Subdued operating margins / earnings power (Score ${profitabilityScore})`);
  }

  // 3. Solvency (0 - 100)
  // Evaluates Debt-to-Equity, Debt-to-Assets, Interest Coverage
  let solvencyScore: number | null = null;
  const solvItems: number[] = [];
  if (m.debtToEquity != null) {
    if (m.debtToEquity <= 0.5) solvItems.push(95);
    else if (m.debtToEquity <= 1.0) solvItems.push(85);
    else if (m.debtToEquity <= 1.8) solvItems.push(65);
    else if (m.debtToEquity <= 3.0) solvItems.push(40);
    else solvItems.push(15);
  }
  if (m.debtToAssets != null) {
    if (m.debtToAssets <= 0.3) solvItems.push(95);
    else if (m.debtToAssets <= 0.5) solvItems.push(80);
    else if (m.debtToAssets <= 0.7) solvItems.push(55);
    else solvItems.push(20);
  }
  if (m.interestCoverage != null) {
    if (m.interestCoverage >= 6.0) solvItems.push(95);
    else if (m.interestCoverage >= 3.5) solvItems.push(80);
    else if (m.interestCoverage >= 1.5) solvItems.push(60);
    else if (m.interestCoverage >= 1.0) solvItems.push(35);
    else solvItems.push(10);
  }
  if (solvItems.length > 0) {
    solvencyScore = Math.round(solvItems.reduce((a, b) => a + b, 0) / solvItems.length);
    if (solvencyScore >= 75) strengths.push(`Prudent capital structure and low leverage risk (Score ${solvencyScore})`);
    else if (solvencyScore < 50) weaknesses.push(`High debt burden or interest coverage pressure (Score ${solvencyScore})`);
  }

  // 4. Efficiency (0 - 100)
  // Evaluates Asset Turnover
  let efficiencyScore: number | null = null;
  const effItems: number[] = [];
  if (m.assetTurnover != null) {
    if (m.assetTurnover >= 1.8) effItems.push(95);
    else if (m.assetTurnover >= 1.2) effItems.push(85);
    else if (m.assetTurnover >= 0.8) effItems.push(70);
    else if (m.assetTurnover >= 0.5) effItems.push(50);
    else effItems.push(30);
  }
  if (effItems.length > 0) {
    efficiencyScore = Math.round(effItems.reduce((a, b) => a + b, 0) / effItems.length);
    if (efficiencyScore >= 75) strengths.push(`High asset velocity and turnover efficiency (Score ${efficiencyScore})`);
    else if (efficiencyScore < 50) weaknesses.push(`Asset utilization is below optimal benchmark (Score ${efficiencyScore})`);
  }

  // 5. Growth & Cash Flow (0 - 100)
  let growthScore: number | null = null;
  const growthItems: number[] = [];
  if (m.revenueGrowth != null) {
    if (m.revenueGrowth >= 0.20) growthItems.push(95);
    else if (m.revenueGrowth >= 0.10) growthItems.push(85);
    else if (m.revenueGrowth >= 0.03) growthItems.push(70);
    else if (m.revenueGrowth >= 0) growthItems.push(55);
    else growthItems.push(25);
  }
  if (m.netIncomeGrowth != null) {
    if (m.netIncomeGrowth >= 0.20) growthItems.push(95);
    else if (m.netIncomeGrowth >= 0.08) growthItems.push(80);
    else if (m.netIncomeGrowth >= 0) growthItems.push(60);
    else growthItems.push(25);
  }
  if (m.freeCashFlow != null && m.netIncome != null && m.netIncome > 0) {
    const fcfConversion = m.freeCashFlow / m.netIncome;
    if (fcfConversion >= 1.0) growthItems.push(95);
    else if (fcfConversion >= 0.7) growthItems.push(80);
    else if (fcfConversion >= 0.3) growthItems.push(60);
    else growthItems.push(35);
  }
  if (growthItems.length > 0) {
    growthScore = Math.round(growthItems.reduce((a, b) => a + b, 0) / growthItems.length);
  }

  // Compute Overall Weighted Score
  const categories = [
    { score: liquidityScore, weight: weights.liquidity, name: 'Liquidity' },
    { score: profitabilityScore, weight: weights.profitability, name: 'Profitability' },
    { score: solvencyScore, weight: weights.solvency, name: 'Solvency' },
    { score: efficiencyScore, weight: weights.efficiency, name: 'Efficiency' },
    { score: growthScore, weight: weights.growth, name: 'Growth' },
  ];

  const available = categories.filter((c) => c.score != null);
  const dataCompleteness = Math.round((available.length / 5) * 100);

  if (available.length === 0) {
    return {
      liquidity: null,
      profitability: null,
      solvency: null,
      efficiency: null,
      growth: null,
      overall: null,
      rating: 'Insufficient Data',
      ratingColor: 'text-slate-400',
      dataCompleteness: 0,
      strengths: [],
      weaknesses: ['Insufficient reported statement data to compute health score.'],
      whySummary: 'Data is insufficient to compute financial health dimensions.',
    };
  }

  const totalAvailableWeight = available.reduce((s, c) => s + c.weight, 0);
  const weightedSum = available.reduce((s, c) => s + (c.score! * c.weight), 0);
  const overall = Math.round(clamp(weightedSum / (totalAvailableWeight || 1)));

  let rating: HealthCategoryScores['rating'] = 'Fair';
  let ratingColor = 'text-amber-400';

  if (overall >= 85) {
    rating = 'Excellent';
    ratingColor = 'text-emerald-400';
  } else if (overall >= 70) {
    rating = 'Strong';
    ratingColor = 'text-emerald-500';
  } else if (overall >= 55) {
    rating = 'Fair';
    ratingColor = 'text-amber-400';
  } else if (overall >= 40) {
    rating = 'Weak';
    ratingColor = 'text-orange-400';
  } else {
    rating = 'Critical';
    ratingColor = 'text-red-500';
  }

  // Build readable explanation
  const topCategories = [...available].sort((a, b) => b.score! - a.score!);
  const best = topCategories[0];
  const lowest = topCategories[topCategories.length - 1];

  let whySummary = `Overall score of ${overall}/100 (${rating}). `;
  if (best.score! >= 70) {
    whySummary += `Driven primarily by strong ${best.name} (${best.score}/100)`;
  }
  if (lowest.score! < 60 && lowest.name !== best.name) {
    whySummary += `, while ${lowest.name} (${lowest.score}/100) represents the primary area of vulnerability.`;
  } else {
    whySummary += '.';
  }

  return {
    liquidity: liquidityScore,
    profitability: profitabilityScore,
    solvency: solvencyScore,
    efficiency: efficiencyScore,
    growth: growthScore,
    overall,
    rating,
    ratingColor,
    dataCompleteness,
    strengths,
    weaknesses,
    whySummary,
  };
}
