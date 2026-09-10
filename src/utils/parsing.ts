/**
 * Robust financial number parser
 * Handles accounting negatives (1,250), trailing minuses (1,250-),
 * scale suffixes (1.5M, 2.3B, 500K), currencies, percentages, and distinguishes 0 from null.
 */

const MISSING_TOKENS = new Set([
  'n/a',
  'na',
  'n.a.',
  '-',
  '--',
  '—',
  '–',
  'nm',
  'null',
  'undefined',
  'none',
  '#n/a',
  '#value!',
  '#ref!',
  '.',
  '',
]);

export function parseFinancialValue(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return isNaN(raw) || !isFinite(raw) ? null : raw;
  }
  if (typeof raw === 'boolean') return null;

  let str = String(raw).trim();
  if (str === '') return null;

  const lower = str.toLowerCase();
  if (MISSING_TOKENS.has(lower)) return null;

  // Genuine zero quick-check
  if (/^[-+]?\$?[€£¥₹]?\s*0+(\.0+)?%?$/.test(str) || str === '(0)' || str === '(0.00)') {
    return 0;
  }

  let isNegative = false;

  // Accounting parenthesis: (1,250.50) or ($1.5M)
  if (str.startsWith('(') && str.endsWith(')')) {
    isNegative = true;
    str = str.slice(1, -1).trim();
  }

  // Trailing minus: 1250- or 1,250.00-
  if (str.endsWith('-')) {
    isNegative = true;
    str = str.slice(0, -1).trim();
  }

  // Leading minus or plus
  if (str.startsWith('-')) {
    isNegative = true;
    str = str.slice(1).trim();
  } else if (str.startsWith('+')) {
    str = str.slice(1).trim();
  }

  // Strip currency symbols, currency codes and quotes
  str = str.replace(/["'\$€£¥₹]/g, '').trim();
  str = str.replace(/^(usd|eur|gbp|aed|sar|pkr|inr|cad|aud|chf)\s*/i, '').trim();
  str = str.replace(/\s*(usd|eur|gbp|aed|sar|pkr|inr|cad|aud|chf)$/i, '').trim();

  // Trailing or embedded percentage
  let isPercentage = false;
  if (str.endsWith('%')) {
    isPercentage = true;
    str = str.slice(0, -1).trim();
  }

  // Multiplier suffixes (e.g. 1.5M, 2.3B, 500K)
  let multiplier = 1;
  const suffixMatch = str.match(/([kmbt]|thousand|million|billion|trillion|mm|bn)$/i);
  if (suffixMatch) {
    const s = suffixMatch[0].toLowerCase();
    if (s === 'k' || s === 'thousand') multiplier = 1e3;
    else if (s === 'm' || s === 'million' || s === 'mm') multiplier = 1e6;
    else if (s === 'b' || s === 'billion' || s === 'bn') multiplier = 1e9;
    else if (s === 't' || s === 'trillion') multiplier = 1e12;
    str = str.slice(0, str.length - suffixMatch[0].length).trim();
  }

  // European vs US number formatting:
  // e.g. "1.250,50" -> dot is thousand separator, comma is decimal
  // e.g. "1,250.50" -> comma is thousand separator, dot is decimal
  if (str.includes('.') && str.includes(',')) {
    const lastDot = str.lastIndexOf('.');
    const lastComma = str.lastIndexOf(',');
    if (lastComma > lastDot) {
      // European format (1.234,56)
      str = str.replace(/\./g, '').replace(',', '.');
    } else {
      // Standard US format (1,234.56)
      str = str.replace(/,/g, '');
    }
  } else if (str.includes(',')) {
    // Only commas present: could be thousand separator "1,250" or decimal "12,5"
    const parts = str.split(',');
    if (parts.length === 2 && parts[1].length !== 3) {
      // Decimal comma: e.g. "12,5" or "0,75"
      str = str.replace(',', '.');
    } else {
      // Thousands separator: e.g. "1,250" or "1,250,000"
      str = str.replace(/,/g, '');
    }
  }

  // Remove any remaining whitespace
  str = str.replace(/\s+/g, '');

  if (str === '' || isNaN(Number(str))) {
    return null;
  }

  const parsed = parseFloat(str);
  if (isNaN(parsed) || !isFinite(parsed)) {
    return null;
  }

  let result = parsed * multiplier;
  if (isPercentage) {
    result = result / 100;
  }
  if (isNegative && result !== 0) {
    result = -result;
  }

  return result;
}
