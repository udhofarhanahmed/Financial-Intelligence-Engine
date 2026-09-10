import { COLUMN_ALIASES } from '../constants/columnAliases';
import { RawDataRow, MappedDataRow, ColumnMapping, ColumnConfidence, MappingReview } from '../types';
import { parseFinancialValue } from './parsing';

// Enhanced fuzzy matching with confidence scoring
export function autoMapColumns(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  const usedHeaders = new Set<string>();

  Object.entries(COLUMN_ALIASES).forEach(([canonical, aliases]) => {
    for (const alias of aliases) {
      const match = headers.find((h) => {
        const hLower = h.toLowerCase().replace(/[_\s-]+/g, '');
        const aLower = alias.toLowerCase().replace(/[_\s-]+/g, '');
        return hLower === aLower || hLower.includes(aLower);
      });

      if (match && !usedHeaders.has(match)) {
        mapping[canonical] = match;
        usedHeaders.add(match);
        break;
      }
    }
  });

  return mapping;
}

// Get confidence score for each mapping
export function getMappingConfidence(headers: string[]): ColumnConfidence[] {
  const confidences: ColumnConfidence[] = [];

  Object.entries(COLUMN_ALIASES).forEach(([canonical, aliases]) => {
    let bestMatch: string | null = null;
    let bestConfidence = 0;
    const alternatives: string[] = [];

    headers.forEach((h) => {
      const hLower = h.toLowerCase().replace(/[_\s-]+/g, '');
      let confidence = 0;

      aliases.forEach((alias) => {
        const aLower = alias.toLowerCase().replace(/[_\s-]+/g, '');

        if (hLower === aLower) {
          confidence = 1.0;
        } else if (hLower.includes(aLower) || aLower.includes(hLower)) {
          confidence = 0.8;
        } else if (levenshteinDistance(hLower, aLower) <= 2) {
          confidence = 0.6;
        }

        if (confidence > bestConfidence) {
          bestConfidence = confidence;
          bestMatch = h;
        }

        if (confidence > 0.5) {
          alternatives.push(h);
        }
      });
    });

    confidences.push({
      canonical,
      mapped: bestMatch,
      confidence: bestConfidence,
      alternatives,
    });
  });

  return confidences;
}

// Simple Levenshtein distance for fuzzy matching
function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[str2.length][str1.length];
}

// Get full mapping review
export function getMappingReview(headers: string[]): MappingReview {
  const confidences = getMappingConfidence(headers);
  const mappedHeaders = confidences.filter((c) => c.mapped).map((c) => c.mapped!);
  const unmappedHeaders = headers.filter((h) => !mappedHeaders.includes(h));
  const unmappedCanonicals = confidences.filter((c) => !c.mapped).map((c) => c.canonical);

  return {
    columns: confidences,
    unmappedHeaders,
    unmappedCanonicals,
  };
}

export function applyMapping(rows: RawDataRow[], mapping: ColumnMapping): MappedDataRow[] {
  return rows.map((row) => {
    const mapped: Record<string, any> = {};

    Object.entries(mapping).forEach(([canonical, rawCol]) => {
      const rawVal = row[rawCol];
      if (canonical === 'company') {
        mapped[canonical] = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : 'Unknown';
      } else if (canonical === 'period') {
        if (typeof rawVal === 'number') {
          mapped[canonical] = Math.round(rawVal);
        } else if (typeof rawVal === 'string') {
          // Extract 4-digit year or number
          const match = rawVal.match(/\b(19\d\d|20\d\d)\b/);
          if (match) {
            mapped[canonical] = parseInt(match[1], 10);
          } else {
            const parsed = parseFinancialValue(rawVal);
            mapped[canonical] = parsed !== null ? Math.round(parsed) : null;
          }
        } else {
          mapped[canonical] = null;
        }
      } else {
        mapped[canonical] = parseFinancialValue(rawVal);
      }
    });

    return mapped as MappedDataRow;
  });
}
