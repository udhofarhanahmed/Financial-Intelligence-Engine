import { describe, it, expect } from 'vitest';
import { parseFinancialValue } from '../parsing';
import { validateAccountingEquations } from '../accounting';
import { calculateAltmanZ } from '../altman';
import { computeCategoryScores } from '../scoring';
import { calculateMetrics } from '../financial';
import { MappedDataRow } from '../../types';

describe('Financial Parser', () => {
  it('parses accounting parentheses as negative numbers', () => {
    expect(parseFinancialValue('(1,250.50)')).toBe(-1250.5);
    expect(parseFinancialValue('(500)')).toBe(-500);
    expect(parseFinancialValue('($1,200)')).toBe(-1200);
  });

  it('parses scale multipliers correctly (K, M, B, T)', () => {
    expect(parseFinancialValue('1.5M')).toBe(1500000);
    expect(parseFinancialValue('2.3B')).toBe(2300000000);
    expect(parseFinancialValue('500K')).toBe(500000);
    expect(parseFinancialValue('(1.2M)')).toBe(-1200000);
  });

  it('correctly distinguishes 0 from null or missing tokens', () => {
    expect(parseFinancialValue('0')).toBe(0);
    expect(parseFinancialValue('$0')).toBe(0);
    expect(parseFinancialValue(0)).toBe(0);
    expect(parseFinancialValue('0.00')).toBe(0);
    expect(parseFinancialValue('(0)')).toBe(0);

    expect(parseFinancialValue('N/A')).toBeNull();
    expect(parseFinancialValue('NA')).toBeNull();
    expect(parseFinancialValue('-')).toBeNull();
    expect(parseFinancialValue('—')).toBeNull();
    expect(parseFinancialValue('')).toBeNull();
    expect(parseFinancialValue(null)).toBeNull();
  });

  it('handles European comma decimals', () => {
    expect(parseFinancialValue('1.250,50')).toBe(1250.5);
    expect(parseFinancialValue('12,5%')).toBe(0.125);
  });
});

describe('Accounting Identities Validation', () => {
  it('validates balanced balance sheet (Assets = Liabilities + Equity)', () => {
    const row: MappedDataRow = {
      totalAssets: 1000,
      totalLiabilities: 400,
      shareholdersEquity: 600,
    };
    const res = validateAccountingEquations(row);
    expect(res.balanceSheetBalanced).toBe(true);
    expect(res.balanceSheetDiscrepancy).toBe(0);
  });

  it('detects and flags imbalanced balance sheet', () => {
    const row: MappedDataRow = {
      totalAssets: 1050,
      totalLiabilities: 400,
      shareholdersEquity: 600,
    };
    const res = validateAccountingEquations(row);
    expect(res.balanceSheetBalanced).toBe(false);
    expect(res.balanceSheetDiscrepancy).toBe(50);
  });
});

describe('Altman Z-Score Suite', () => {
  it('does not fabricate market value of equity when marketCap is missing', () => {
    const row: MappedDataRow = {
      company: 'TestCo',
      period: 2024,
      totalAssets: 1000,
      currentAssets: 400,
      currentLiabilities: 200,
      totalLiabilities: 500,
      shareholdersEquity: 500,
      revenue: 1200,
      operatingIncome: 150,
      retainedEarnings: 300,
    };

    // By default without market cap, selects Z' (Private) model using Book Value of Equity
    const res = calculateAltmanZ(row);
    expect(res.model).toBe('z_prime');
    expect(res.score).not.toBeNull();
    expect(res.warning).toBeUndefined();

    // If forced to Original Public model without market cap, score should be null or warn
    const originalRes = calculateAltmanZ(row, 'original');
    expect(originalRes.warning).toBeDefined();
    expect(originalRes.components.find((c) => c.code === 'X4')?.factorValue).toBeNull();
  });
});

describe('Category-based Health Scoring', () => {
  it('computes 5 category scores and weighted overall', () => {
    const row: MappedDataRow = {
      company: 'Alpha',
      period: 2024,
      revenue: 1000,
      cogs: 600,
      operatingIncome: 200,
      netIncome: 150,
      totalAssets: 1000,
      currentAssets: 500,
      currentLiabilities: 250,
      totalLiabilities: 400,
      totalDebt: 200,
      shareholdersEquity: 600,
      interestExpense: 20,
    };

    const metrics = calculateMetrics(row);
    expect(metrics.healthDetails).toBeDefined();
    expect(metrics.healthDetails?.overall).toBeGreaterThan(0);
    expect(metrics.healthDetails?.rating).toBeDefined();
    expect(metrics.healthDetails?.whySummary).toBeTruthy();
  });
});
