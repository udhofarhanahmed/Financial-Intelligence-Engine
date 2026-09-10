import { MappedDataRow, AltmanZResult, AltmanComponent } from '../types';
import { safeDiv } from './formatting';

/**
 * Altman Z-Score Suite with exact academic specifications:
 * 1. Original Z-Score (1968) - Public manufacturing (strictly requires Market Cap)
 * 2. Z'-Score (1983) - Private manufacturing / corporate (uses Book Value of Equity)
 * 3. Z''-Score (1993) - Non-manufacturing, services & emerging markets (excludes Sales/Assets)
 *
 * Missing inputs are NEVER manufactured.
 */
export function calculateAltmanZ(
  row: MappedDataRow,
  preferredModel?: 'original' | 'z_prime' | 'z_double_prime',
  industryKey?: string
): AltmanZResult {
  const totalAssets = row.totalAssets;
  const currentAssets = row.currentAssets;
  const currentLiabilities = row.currentLiabilities;
  const totalLiabilities = row.totalLiabilities ?? (row.totalDebt && currentLiabilities ? row.totalDebt + currentLiabilities : null);
  const operatingIncome = row.operatingIncome;
  const revenue = row.revenue;
  const shareholdersEquity = row.shareholdersEquity;
  const retainedEarnings = row.retainedEarnings;
  const marketCap = row.marketCap;

  // Calculate Working Capital: strictly requires both current assets and current liabilities
  const workingCapital =
    currentAssets != null && currentLiabilities != null ? currentAssets - currentLiabilities : null;

  // Determine Factor Values (safeDiv returns null if either term is null)
  const x1 = safeDiv(workingCapital, totalAssets);
  const x2 = retainedEarnings != null ? safeDiv(retainedEarnings, totalAssets) : null;
  const x3 = safeDiv(operatingIncome, totalAssets);
  const x4_mve = marketCap != null ? safeDiv(marketCap, totalLiabilities) : null;
  const x4_bve = shareholdersEquity != null ? safeDiv(shareholdersEquity, totalLiabilities) : null;
  const x5 = safeDiv(revenue, totalAssets);

  // Auto-select model if not specified:
  // If market cap is provided -> original public model can be run.
  // Otherwise, default to private Z' (or Z'' for services/retail).
  const isNonMfg = industryKey === 'retail' || industryKey === 'technology' || industryKey === 'healthcare';
  let model: 'original' | 'z_prime' | 'z_double_prime';

  if (preferredModel) {
    model = preferredModel;
  } else if (marketCap != null && !isNonMfg) {
    model = 'original';
  } else if (isNonMfg) {
    model = 'z_double_prime';
  } else {
    model = 'z_prime';
  }

  // Model-specific calculation
  if (model === 'original') {
    const components: AltmanComponent[] = [
      {
        name: 'Working Capital / Total Assets',
        code: 'X1',
        factorValue: x1,
        coefficient: 1.2,
        weightedValue: x1 != null ? 1.2 * x1 : null,
        formula: 'Working Capital ÷ Total Assets',
        description: 'Measures short-term net liquid assets relative to total enterprise size.',
      },
      {
        name: 'Retained Earnings / Total Assets',
        code: 'X2',
        factorValue: x2,
        coefficient: 1.4,
        weightedValue: x2 != null ? 1.4 * x2 : null,
        formula: 'Cumulative Retained Earnings ÷ Total Assets',
        description: 'Measures cumulative profitability over time and asset funding via earnings.',
      },
      {
        name: 'EBIT / Total Assets',
        code: 'X3',
        factorValue: x3,
        coefficient: 3.3,
        weightedValue: x3 != null ? 3.3 * x3 : null,
        formula: 'Operating Income (EBIT) ÷ Total Assets',
        description: 'Measures asset earning power unadjusted for tax and leverage.',
      },
      {
        name: 'Market Value Equity / Total Liabilities',
        code: 'X4',
        factorValue: x4_mve,
        coefficient: 0.6,
        weightedValue: x4_mve != null ? 0.6 * x4_mve : null,
        formula: 'Market Capitalization ÷ Total Liabilities',
        description: 'Measures enterprise market equity cushion before insolvency.',
      },
      {
        name: 'Sales / Total Assets',
        code: 'X5',
        factorValue: x5,
        coefficient: 0.999,
        weightedValue: x5 != null ? 0.999 * x5 : null,
        formula: 'Net Revenue ÷ Total Assets',
        description: 'Capital turnover: asset efficiency generating sales.',
      },
    ];

    const hasMissingInput = components.some((c) => c.weightedValue == null);
    let score: number | null = null;
    let zone: 'SAFE' | 'GREY' | 'DISTRESS' | 'UNAVAILABLE' = 'UNAVAILABLE';
    let zoneLabel = 'Insufficient Data';
    let warning: string | undefined;

    if (x4_mve == null) {
      warning = 'Market capitalization is required for the Original Public Z-Score model. Consider switching to Z\'-Score (Private) or Z\'\'-Score (General).';
    } else if (x2 == null) {
      warning = 'Retained earnings is not provided. The model requires historical cumulative retained earnings to compute X2.';
    }

    if (!hasMissingInput) {
      score = components.reduce((sum, c) => sum + (c.weightedValue || 0), 0);
      if (score > 2.99) {
        zone = 'SAFE';
        zoneLabel = 'Safe Zone (Z > 2.99)';
      } else if (score >= 1.81) {
        zone = 'GREY';
        zoneLabel = 'Grey / Caution Zone (1.81 - 2.99)';
      } else {
        zone = 'DISTRESS';
        zoneLabel = 'Distress / Insolvency Zone (Z < 1.81)';
      }
    }

    return {
      score: score != null ? Math.round(score * 100) / 100 : null,
      model: 'original',
      modelName: 'Original Altman Z-Score (Public Manufacturing)',
      zone,
      zoneLabel,
      applicability: 'Intended for publicly traded manufacturing companies with observable market equity value.',
      warning,
      components,
    };
  }

  if (model === 'z_prime') {
    // Altman Z'-Score for Private Firms (1983)
    const components: AltmanComponent[] = [
      {
        name: 'Working Capital / Total Assets',
        code: 'X1',
        factorValue: x1,
        coefficient: 0.717,
        weightedValue: x1 != null ? 0.717 * x1 : null,
        formula: 'Working Capital ÷ Total Assets',
        description: 'Liquid asset cushion relative to total assets.',
      },
      {
        name: 'Retained Earnings / Total Assets',
        code: 'X2',
        factorValue: x2,
        coefficient: 0.847,
        weightedValue: x2 != null ? 0.847 * x2 : null,
        formula: 'Retained Earnings ÷ Total Assets',
        description: 'Cumulative earned equity efficiency.',
      },
      {
        name: 'EBIT / Total Assets',
        code: 'X3',
        factorValue: x3,
        coefficient: 3.107,
        weightedValue: x3 != null ? 3.107 * x3 : null,
        formula: 'Operating Income ÷ Total Assets',
        description: 'Operating profitability of the asset base.',
      },
      {
        name: 'Book Value Equity / Total Liabilities',
        code: 'X4',
        factorValue: x4_bve,
        coefficient: 0.42,
        weightedValue: x4_bve != null ? 0.42 * x4_bve : null,
        formula: "Shareholders' Equity ÷ Total Liabilities",
        description: 'Balance sheet equity buffer against liabilities (no market cap required).',
      },
      {
        name: 'Sales / Total Assets',
        code: 'X5',
        factorValue: x5,
        coefficient: 0.998,
        weightedValue: x5 != null ? 0.998 * x5 : null,
        formula: 'Revenue ÷ Total Assets',
        description: 'Asset turnover ratio.',
      },
    ];

    const hasMissingInput = components.some((c) => c.weightedValue == null);
    let score: number | null = null;
    let zone: 'SAFE' | 'GREY' | 'DISTRESS' | 'UNAVAILABLE' = 'UNAVAILABLE';
    let zoneLabel = 'Insufficient Data';
    let warning: string | undefined;

    if (x2 == null) {
      warning = 'Retained earnings column not mapped or unavailable. X2 is required for full Z\'-Score.';
    }

    if (!hasMissingInput) {
      score = components.reduce((sum, c) => sum + (c.weightedValue || 0), 0);
      if (score > 2.9) {
        zone = 'SAFE';
        zoneLabel = 'Safe Zone (Z\' > 2.90)';
      } else if (score >= 1.23) {
        zone = 'GREY';
        zoneLabel = 'Grey / Caution Zone (1.23 - 2.90)';
      } else {
        zone = 'DISTRESS';
        zoneLabel = 'Distress Zone (Z\' < 1.23)';
      }
    }

    return {
      score: score != null ? Math.round(score * 100) / 100 : null,
      model: 'z_prime',
      modelName: "Altman Z'-Score (Private Manufacturing)",
      zone,
      zoneLabel,
      applicability: 'Designed for privately held manufacturing companies using balance sheet book value of equity.',
      warning,
      components,
    };
  }

  // Model: z_double_prime (Non-manufacturing, service & emerging markets)
  const components: AltmanComponent[] = [
    {
      name: 'Working Capital / Total Assets',
      code: 'X1',
      factorValue: x1,
      coefficient: 6.56,
      weightedValue: x1 != null ? 6.56 * x1 : null,
      formula: 'Working Capital ÷ Total Assets',
      description: 'Liquidity buffer relative to asset base.',
    },
    {
      name: 'Retained Earnings / Total Assets',
      code: 'X2',
      factorValue: x2,
      coefficient: 3.26,
      weightedValue: x2 != null ? 3.26 * x2 : null,
      formula: 'Retained Earnings ÷ Total Assets',
      description: 'Cumulative earned profitability.',
    },
    {
      name: 'EBIT / Total Assets',
      code: 'X3',
      factorValue: x3,
      coefficient: 6.72,
      weightedValue: x3 != null ? 6.72 * x3 : null,
      formula: 'Operating Income ÷ Total Assets',
      description: 'Asset earning productivity.',
    },
    {
      name: 'Book Value Equity / Total Liabilities',
      code: 'X4',
      factorValue: x4_bve,
      coefficient: 1.05,
      weightedValue: x4_bve != null ? 1.05 * x4_bve : null,
      formula: "Shareholders' Equity ÷ Total Liabilities",
      description: 'Book financial leverage cushion.',
    },
  ];

  const hasMissingInput = components.some((c) => c.weightedValue == null);
  let score: number | null = null;
  let zone: 'SAFE' | 'GREY' | 'DISTRESS' | 'UNAVAILABLE' = 'UNAVAILABLE';
  let zoneLabel = 'Insufficient Data';
  let warning: string | undefined;

  if (x2 == null) {
    warning = 'Retained earnings column not mapped. X2 is required for standard Z\'\'-Score.';
  }

  if (!hasMissingInput) {
    score = components.reduce((sum, c) => sum + (c.weightedValue || 0), 0);
    if (score > 2.6) {
      zone = 'SAFE';
      zoneLabel = 'Safe Zone (Z\'\' > 2.60)';
    } else if (score >= 1.1) {
      zone = 'GREY';
      zoneLabel = 'Grey / Caution Zone (1.10 - 2.60)';
    } else {
      zone = 'DISTRESS';
      zoneLabel = 'Distress Zone (Z\'\' < 1.10)';
    }
  }

  return {
    score: score != null ? Math.round(score * 100) / 100 : null,
    model: 'z_double_prime',
    modelName: "Altman Z''-Score (Non-Manufacturing & Services)",
    zone,
    zoneLabel,
    applicability: 'Designed for non-manufacturing and service firms by excluding capital turnover to avoid sector bias.',
    warning,
    components,
  };
}
