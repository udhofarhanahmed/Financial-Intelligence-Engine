import { MappedDataRow, AccountingValidation } from '../types';

/**
 * Validates fundamental accounting identities and flags reconciliation discrepancies.
 * Missing fields are never assumed to be zero; validations only execute when required data is present.
 */
export function validateAccountingEquations(row: MappedDataRow): AccountingValidation {
  const notes: string[] = [];
  const epsilon = 1.0; // Rounding tolerance for financial statement reporting ($1 or less)

  // 1. Balance Sheet Identity: Assets = Liabilities + Equity
  let balanceSheetBalanced: boolean | null = null;
  let balanceSheetDiscrepancy: number | null = null;
  let balanceSheetDiscrepancyPct: number | null = null;

  if (
    row.totalAssets !== undefined &&
    row.totalAssets !== null &&
    row.totalLiabilities !== undefined &&
    row.totalLiabilities !== null &&
    row.shareholdersEquity !== undefined &&
    row.shareholdersEquity !== null
  ) {
    const expectedAssets = row.totalLiabilities + row.shareholdersEquity;
    balanceSheetDiscrepancy = Math.round((row.totalAssets - expectedAssets) * 100) / 100;
    const base = Math.abs(row.totalAssets) || 1;
    balanceSheetDiscrepancyPct = Math.round((Math.abs(balanceSheetDiscrepancy) / base) * 10000) / 100;

    if (Math.abs(balanceSheetDiscrepancy) <= epsilon || balanceSheetDiscrepancyPct < 0.1) {
      balanceSheetBalanced = true;
    } else {
      balanceSheetBalanced = false;
      const formattedDiff = balanceSheetDiscrepancy.toLocaleString(undefined, { maximumFractionDigits: 2 });
      notes.push(
        `Balance sheet out of balance by ${formattedDiff} (${balanceSheetDiscrepancyPct.toFixed(2)}% of assets). Assets: ${row.totalAssets.toLocaleString()}, Liabilities: ${row.totalLiabilities.toLocaleString()}, Equity: ${row.shareholdersEquity.toLocaleString()}`
      );
    }
  } else {
    const missing: string[] = [];
    if (row.totalAssets == null) missing.push('Total Assets');
    if (row.totalLiabilities == null) missing.push('Total Liabilities');
    if (row.shareholdersEquity == null) missing.push("Shareholders' Equity");
    notes.push(`Balance sheet identity cannot be verified: missing ${missing.join(', ')}.`);
  }

  // 2. Gross Profit Identity: Gross Profit = Revenue - COGS
  let grossProfitReconciled: boolean | null = null;
  let grossProfitDiscrepancy: number | null = null;

  if (
    row.grossProfit !== undefined &&
    row.grossProfit !== null &&
    row.revenue !== undefined &&
    row.revenue !== null &&
    row.cogs !== undefined &&
    row.cogs !== null
  ) {
    const expectedGP = row.revenue - row.cogs;
    grossProfitDiscrepancy = Math.round((row.grossProfit - expectedGP) * 100) / 100;
    if (Math.abs(grossProfitDiscrepancy) <= epsilon) {
      grossProfitReconciled = true;
    } else {
      grossProfitReconciled = false;
      notes.push(
        `Reported Gross Profit (${row.grossProfit.toLocaleString()}) does not match Revenue - COGS (${expectedGP.toLocaleString()}). Discrepancy: ${grossProfitDiscrepancy.toLocaleString()}`
      );
    }
  }

  // 3. Operating Income Identity: Operating Income = Gross Profit - Operating Expenses
  let operatingIncomeReconciled: boolean | null = null;
  let operatingIncomeDiscrepancy: number | null = null;

  if (
    row.operatingIncome !== undefined &&
    row.operatingIncome !== null &&
    row.grossProfit !== undefined &&
    row.grossProfit !== null &&
    row.operatingExpenses !== undefined &&
    row.operatingExpenses !== null
  ) {
    const expectedOI = row.grossProfit - row.operatingExpenses;
    operatingIncomeDiscrepancy = Math.round((row.operatingIncome - expectedOI) * 100) / 100;
    if (Math.abs(operatingIncomeDiscrepancy) <= epsilon) {
      operatingIncomeReconciled = true;
    } else {
      operatingIncomeReconciled = false;
      notes.push(
        `Reported Operating Income (${row.operatingIncome.toLocaleString()}) does not match Gross Profit - OpEx (${expectedOI.toLocaleString()}). Discrepancy: ${operatingIncomeDiscrepancy.toLocaleString()}`
      );
    }
  }

  // 4. Net Income Flow: Net Income = Operating Income - Interest Expense - Tax Expense (if items available)
  let netIncomeReconciled: boolean | null = null;
  let netIncomeDiscrepancy: number | null = null;

  if (
    row.netIncome !== undefined &&
    row.netIncome !== null &&
    row.operatingIncome !== undefined &&
    row.operatingIncome !== null &&
    row.interestExpense !== undefined &&
    row.interestExpense !== null &&
    row.taxExpense !== undefined &&
    row.taxExpense !== null
  ) {
    const expectedNI = row.operatingIncome - row.interestExpense - row.taxExpense;
    netIncomeDiscrepancy = Math.round((row.netIncome - expectedNI) * 100) / 100;
    if (Math.abs(netIncomeDiscrepancy) <= epsilon) {
      netIncomeReconciled = true;
    } else {
      netIncomeReconciled = false;
      notes.push(
        `Reported Net Income (${row.netIncome.toLocaleString()}) differs from Operating Income - Interest - Taxes (${expectedNI.toLocaleString()}). Discrepancy: ${netIncomeDiscrepancy.toLocaleString()} (may include non-operating items).`
      );
    }
  }

  return {
    balanceSheetBalanced,
    balanceSheetDiscrepancy,
    balanceSheetDiscrepancyPct,
    grossProfitReconciled,
    grossProfitDiscrepancy,
    operatingIncomeReconciled,
    operatingIncomeDiscrepancy,
    netIncomeReconciled,
    netIncomeDiscrepancy,
    notes,
  };
}
