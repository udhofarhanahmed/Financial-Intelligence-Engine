import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { RawDataRow, ColumnMapping, SavedProject } from '../types';
import { COLUMN_ALIASES } from '../constants/columnAliases';

export interface ParseFileResult {
  isProject?: boolean;
  project?: SavedProject;
  data: RawDataRow[];
  headers: string[];
  sheetNames?: string[];
  activeSheet?: string;
  detectedDelimiter?: string;
  detectedHeaderRow?: number;
  fileName: string;
  fileSize: number;
}

// Set of keywords indicating common financial headers
const FINANCIAL_KEYWORDS = new Set([
  'company', 'entity', 'ticker', 'firm', 'business', 'name',
  'period', 'year', 'date', 'fiscal', 'fy', 'quarter',
  'revenue', 'sales', 'turnover', 'income',
  'cogs', 'cost', 'expense', 'operating',
  'assets', 'liabilities', 'equity', 'debt',
  'cash', 'inventory', 'receivables', 'payables',
  'margin', 'ebit', 'ebitda', 'profit'
]);

/**
 * Clean and normalize a header string
 * - Strips UTF-8 Byte Order Mark (BOM: \uFEFF)
 * - Trims whitespace
 * - Removes enclosing quotes
 */
export function cleanHeader(h: string): string {
  if (!h) return '';
  return h
    .replace(/^\uFEFF/, '') // Strip UTF-8 BOM
    .replace(/^["']+|["']+$/g, '') // Strip quotes
    .trim();
}

/**
 * Score a row of strings for its likelihood of being the real column header row
 */
function scoreHeaderRow(row: string[]): number {
  if (!row || row.length < 2) return 0;
  let score = 0;
  const cleaned = row.map(cleanHeader).filter(Boolean);
  if (cleaned.length < 2) return 0;

  for (const cell of cleaned) {
    const lower = cell.toLowerCase().replace(/[^a-z0-9]/g, '');
    for (const kw of FINANCIAL_KEYWORDS) {
      if (lower.includes(kw)) {
        score += 2;
        break;
      }
    }
  }

  // Bonus for uniqueness (headers should be distinct)
  const uniqueCount = new Set(cleaned.map(c => c.toLowerCase())).size;
  if (uniqueCount === cleaned.length) {
    score += 1;
  }

  return score;
}

/**
 * Parses any financial file (CSV, TSV, TXT, XLSX, XLS, XLSM, XLSB, JSON)
 */
export async function parseFinancialFile(
  file: File,
  targetSheetName?: string,
  onProgress?: (ratio: number) => void
): Promise<ParseFileResult> {
  const fileName = file.name;
  const fileSize = file.size;
  const ext = fileName.toLowerCase().split('.').pop() || '';

  onProgress?.(0.1);

  // 1. JSON / FIE Project files
  if (ext === 'json') {
    onProgress?.(0.3);
    const text = await file.text();
    onProgress?.(0.6);
    try {
      const parsed = JSON.parse(text);

      // Check if it's an FIE Project file
      if (parsed.project && Array.isArray(parsed.project.rawData)) {
        onProgress?.(1.0);
        return {
          isProject: true,
          project: parsed.project,
          data: parsed.project.rawData,
          headers: parsed.project.rawData.length > 0 ? Object.keys(parsed.project.rawData[0]) : [],
          fileName,
          fileSize,
        };
      }

      if (parsed.rawData && Array.isArray(parsed.rawData) && parsed.mapping) {
        onProgress?.(1.0);
        return {
          isProject: true,
          project: parsed as SavedProject,
          data: parsed.rawData,
          headers: parsed.rawData.length > 0 ? Object.keys(parsed.rawData[0]) : [],
          fileName,
          fileSize,
        };
      }

      // Check if it's a raw array of data rows
      let rowArray: any[] = [];
      if (Array.isArray(parsed)) {
        rowArray = parsed;
      } else if (Array.isArray(parsed.data)) {
        rowArray = parsed.data;
      } else if (Array.isArray(parsed.rows)) {
        rowArray = parsed.rows;
      }

      if (rowArray.length > 0 && typeof rowArray[0] === 'object' && rowArray[0] !== null) {
        const headers = Array.from(
          new Set(rowArray.flatMap(r => Object.keys(r)))
        ).map(cleanHeader);

        const cleanData: RawDataRow[] = rowArray.map(r => {
          const row: RawDataRow = {};
          for (const key of Object.keys(r)) {
            row[cleanHeader(key)] = r[key];
          }
          return row;
        });

        onProgress?.(1.0);
        return {
          data: cleanData,
          headers,
          fileName,
          fileSize,
        };
      }

      throw new Error('JSON file is not a valid project file or array of financial records.');
    } catch (e: any) {
      throw new Error(`JSON parsing failed: ${e.message}`);
    }
  }

  // 2. Excel Spreadsheets (.xlsx, .xls, .xlsm, .xlsb)
  if (['xlsx', 'xls', 'xlsm', 'xlsb'].includes(ext)) {
    onProgress?.(0.2);
    const arrayBuffer = await file.arrayBuffer();
    onProgress?.(0.4);

    const workbook = XLSX.read(arrayBuffer, {
      type: 'array',
      cellDates: true,
      raw: false, // Formatted text for currencies and accounting brackets
      dense: false,
    });

    const sheetNames = workbook.SheetNames;
    if (!sheetNames || sheetNames.length === 0) {
      throw new Error('The uploaded Excel workbook contains no sheets.');
    }

    // Determine the sheet to read:
    // If user specified a sheet, use it; otherwise find the best sheet
    let selectedSheet = targetSheetName && sheetNames.includes(targetSheetName)
      ? targetSheetName
      : sheetNames[0];

    // If no target sheet specified and multiple sheets exist, check for financial keyword matches
    if (!targetSheetName && sheetNames.length > 1) {
      const keywordMatch = sheetNames.find(name => {
        const lower = name.toLowerCase();
        return (
          lower.includes('data') ||
          lower.includes('financial') ||
          lower.includes('statement') ||
          lower.includes('summary') ||
          lower.includes('p&l') ||
          lower.includes('income') ||
          lower.includes('balance') ||
          lower.includes('model')
        );
      });
      if (keywordMatch) {
        selectedSheet = keywordMatch;
      }
    }

    onProgress?.(0.6);
    const worksheet = workbook.Sheets[selectedSheet];
    if (!worksheet) {
      throw new Error(`Sheet "${selectedSheet}" could not be opened.`);
    }

    // Read sheet as 2D array of strings to inspect headers
    const rawRows = XLSX.utils.sheet_to_json<any[]>(worksheet, {
      header: 1,
      defval: '',
      blankrows: false,
    });

    if (!rawRows || rawRows.length === 0) {
      throw new Error(`Sheet "${selectedSheet}" appears to be empty.`);
    }

    // Scan first 10 rows to detect the true header row
    let headerRowIndex = 0;
    let bestScore = -1;
    const maxScan = Math.min(rawRows.length, 10);

    for (let i = 0; i < maxScan; i++) {
      const candidate = (rawRows[i] || []).map(String);
      const score = scoreHeaderRow(candidate);
      if (score > bestScore) {
        bestScore = score;
        headerRowIndex = i;
      }
    }

    // Extract headers from the detected header row
    const rawHeaders = (rawRows[headerRowIndex] || []).map(String);
    const cleanHeaders: string[] = [];
    rawHeaders.forEach((h, idx) => {
      const cleaned = cleanHeader(h);
      if (cleaned) {
        cleanHeaders.push(cleaned);
      } else {
        // Fallback for unnamed columns
        cleanHeaders.push(`Column_${idx + 1}`);
      }
    });

    // Build data objects from remaining rows
    const dataRows: RawDataRow[] = [];
    for (let i = headerRowIndex + 1; i < rawRows.length; i++) {
      const rowArr = rawRows[i];
      if (!rowArr || rowArr.length === 0) continue;

      const rowObj: RawDataRow = {};
      let hasData = false;

      cleanHeaders.forEach((header, colIdx) => {
        const val = rowArr[colIdx];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          rowObj[header] = typeof val === 'string' ? val.trim() : val;
          hasData = true;
        } else {
          rowObj[header] = null;
        }
      });

      if (hasData) {
        dataRows.push(rowObj);
      }
    }

    onProgress?.(1.0);
    return {
      data: dataRows,
      headers: cleanHeaders,
      sheetNames,
      activeSheet: selectedSheet,
      detectedHeaderRow: headerRowIndex + 1,
      fileName,
      fileSize,
    };
  }

  // 3. Text & Delimited formats (.csv, .tsv, .tab, .txt)
  onProgress?.(0.3);
  const textContent = await file.text();
  onProgress?.(0.5);

  // Clean BOM from file text
  const cleanText = textContent.replace(/^\uFEFF/, '');

  return new Promise((resolve, reject) => {
    Papa.parse(cleanText, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
      delimitersToGuess: [',', '\t', ';', '|'],
      transformHeader: (h: string) => cleanHeader(h),
      complete: (results) => {
        onProgress?.(0.9);
        const rawHeaders = results.meta.fields || [];
        const cleanHeaders = rawHeaders.map(cleanHeader).filter(Boolean);

        // Check if Papa grouped everything into one column due to unpredicted delimiter
        if (cleanHeaders.length === 1 && cleanHeaders[0].includes(';')) {
          // Re-parse with semicolon delimiter
          Papa.parse(cleanText, {
            header: true,
            delimiter: ';',
            skipEmptyLines: 'greedy',
            dynamicTyping: false,
            transformHeader: (h: string) => cleanHeader(h),
            complete: (semiResults) => {
              onProgress?.(1.0);
              resolve({
                data: semiResults.data as RawDataRow[],
                headers: (semiResults.meta.fields || []).map(cleanHeader).filter(Boolean),
                detectedDelimiter: ';',
                fileName,
                fileSize,
              });
            },
            error: (err) => reject(new Error(err.message)),
          });
          return;
        }

        onProgress?.(1.0);
        resolve({
          data: results.data as RawDataRow[],
          headers: cleanHeaders,
          detectedDelimiter: results.meta.delimiter,
          fileName,
          fileSize,
        });
      },
      error: (err) => {
        reject(new Error(`Delimited text parsing failed: ${err.message}`));
      },
    });
  });
}
