import React, { useState, useCallback, useRef } from 'react';
import {
  Upload,
  FileText,
  X,
  Zap,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Info,
  Download,
  RefreshCw,
  Settings,
  FileSpreadsheet,
  FolderOpen,
  Layers,
} from 'lucide-react';
import { HealthGauge } from '../ui/HealthGauge';
import { Badge } from '../ui/Badge';
import { ProgressBar } from '../ui/ProgressBar';
import { COLUMN_ALIASES } from '../../constants/columnAliases';
import { autoMapColumns, getMappingReview, applyMapping } from '../../utils/mapping';
import { downloadTemplate } from '../../utils/templates';
import { useFileParser } from '../../hooks/useFileParser';
import { RawDataRow, ColumnMapping, DataQualityIssue, MappingReview, SavedProject } from '../../types';

interface DataDoctorTabProps {
  onDataLoaded: (data: RawDataRow[], mapping: ColumnMapping, industryOverride?: string) => void;
  onLoadDemoData?: () => void;
  onLoadProject?: (project: SavedProject) => void;
}

export function DataDoctorTab({ onDataLoaded, onLoadDemoData, onLoadProject }: DataDoctorTabProps) {
  const {
    status,
    progress,
    data,
    headers,
    error,
    isProject,
    project,
    sheetNames,
    activeSheet,
    parseFile,
    switchSheet,
    cancelParse,
    reset,
  } = useFileParser();

  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [issues, setIssues] = useState<DataQualityIssue[]>([]);
  const [qualityScore, setQualityScore] = useState<number | null>(null);
  const [mappingReview, setMappingReview] = useState<MappingReview | null>(null);
  const [manualMapping, setManualMapping] = useState<Record<string, string>>({});

  const fileRef = useRef<HTMLInputElement>(null);

  const triggerFileInput = () => fileRef.current?.click();

  const diagnose = useCallback((rows: RawDataRow[], hdrs: string[]) => {
    const probs: DataQualityIssue[] = [];
    const review = getMappingReview(hdrs);
    const autoMap = autoMapColumns(hdrs);
    const mapped = Object.keys(autoMap);

    const required = ['company', 'revenue', 'totalAssets', 'netIncome', 'shareholdersEquity'];
    const missing = required.filter((r) => !mapped.includes(r));

    if (missing.length) {
      probs.push({
        id: 'missing_cols',
        severity: 'CRITICAL',
        label: 'Missing Required Columns',
        message: `Cannot find: ${missing.join(', ')}`,
        autoFix: false,
        suggestion: 'Add the missing columns to your CSV or map them manually below.',
      });
    }

    if (!mapped.includes('period')) {
      probs.push({
        id: 'no_period',
        severity: 'MEDIUM',
        label: 'No Period Column',
        message: 'Time series analysis disabled without a period/year column',
        autoFix: false,
        suggestion: 'Add a "period" or "year" column with numeric values (e.g., 2023, 2024)',
      });
    }

    const sampleVal = rows[0]?.[hdrs[0]];
    if (typeof sampleVal === 'string' && /[$,€£]/.test(sampleVal)) {
      probs.push({
        id: 'currency_symbols',
        severity: 'MEDIUM',
        label: 'Currency Symbols Detected',
        message: 'Numeric columns contain currency formatting',
        autoFix: true,
        suggestion: 'Remove currency symbols from numeric columns',
      });
    }

    const negativeEquity = rows.some((r) => {
      const eq = parseFloat(r[autoMap.shareholdersEquity] as string);
      const assets = parseFloat(r[autoMap.totalAssets] as string);
      const liab = parseFloat(r[autoMap.totalLiabilities] as string);
      return (!isNaN(eq) && eq < 0) || (!isNaN(assets) && !isNaN(liab) && liab > assets);
    });

    if (negativeEquity) {
      probs.push({
        id: 'negative_equity',
        severity: 'WARNING',
        label: 'Negative Equity Detected',
        message: 'Some rows show liabilities exceeding assets — verify data accuracy',
        autoFix: false,
      });
    }

    const lowConfidence = review.columns.filter((c) => c.confidence < 0.8 && c.mapped);
    if (lowConfidence.length > 0) {
      probs.push({
        id: 'low_confidence',
        severity: 'INFO',
        label: 'Low Confidence Mappings',
        message: `${lowConfidence.length} column mappings may be incorrect`,
        autoFix: false,
        suggestion: 'Review and confirm mappings in the table below',
      });
    }

    const qs = Math.max(
      0,
      100 -
        missing.length * 15 -
        probs.filter((p) => p.severity === 'CRITICAL').length * 20 -
        probs.filter((p) => p.severity === 'MEDIUM').length * 10 -
        probs.filter((p) => p.severity === 'WARNING').length * 5
    );

    setQualityScore(qs);
    setIssues(probs);
    setMapping(autoMap);
    setMappingReview(review);
  }, []);

  const handleFile = useCallback(
    (f: File) => {
      reset();
      parseFile(f);
    },
    [parseFile, reset]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const f = e.dataTransfer.files[0];
      if (f) {
        const ext = f.name.toLowerCase().split('.').pop() || '';
        const allowed = ['csv', 'tsv', 'tab', 'txt', 'xlsx', 'xls', 'xlsm', 'xlsb', 'json'];
        if (allowed.includes(ext) || f.type.includes('csv') || f.type.includes('excel') || f.type.includes('json')) {
          handleFile(f);
        }
      }
    },
    [handleFile]
  );

  const handleAnalyze = () => {
    if (isProject && project) {
      if (onLoadProject) {
        onLoadProject(project);
        return;
      }
      onDataLoaded(project.rawData, project.mapping, project.industry);
      return;
    }

    if (!data || !headers.length) return;
    const finalMapping = { ...mapping, ...manualMapping };
    onDataLoaded(data, finalMapping);
  };

  const handleManualMap = (canonical: string, header: string) => {
    setManualMapping((prev) => ({ ...prev, [canonical]: header }));
  };

  // Run diagnosis when data is loaded
  React.useEffect(() => {
    if (status === 'complete' && data && headers.length > 0) {
      diagnose(data, headers);
    }
  }, [status, data, headers, diagnose]);

  const severityColor: Record<string, string> = {
    CRITICAL: 'text-red-400 border-red-500/30 bg-red-500/10',
    MEDIUM: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    WARNING: 'text-amber-300 border-amber-400/30 bg-amber-400/10',
    INFO: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
  };

  return (
    <div className="space-y-6">
      {/* Upload Zone */}
      {status === 'idle' || status === 'complete' || status === 'error' || status === 'cancelled' ? (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={triggerFileInput}
          className="border-2 border-dashed border-slate-600 hover:border-indigo-500/60 rounded-2xl p-8 sm:p-14 flex flex-col items-center gap-4 cursor-pointer transition-all group bg-slate-900/50"
        >
          <div className="p-3.5 bg-indigo-500/10 text-indigo-400 rounded-2xl group-hover:scale-105 transition-transform">
            <Upload size={32} />
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-slate-200">Drop your financial data or project file here</div>
            <div className="text-xs text-slate-400 mt-1 max-w-lg">
              Supports CSV, TSV, TXT, Excel (.xlsx, .xls, .xlsm), and FIE Project files (.fie.json) · Multi-sheet & European number support · Client-side processing
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 mt-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerFileInput();
              }}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg text-sm font-semibold transition-all z-10 shadow-lg shadow-indigo-600/20"
            >
              Browse Files
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                downloadTemplate('annual');
              }}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-5 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 z-10"
            >
              <Download size={14} />
              Download Template
            </button>
            {onLoadDemoData && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onLoadDemoData();
                }}
                className="bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-5 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 z-10"
              >
                <Zap size={14} />
                Load Demo Dataset
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.tsv,.tab,.txt,.xlsx,.xls,.xlsm,.xlsb,.json,.fie.json"
            style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }}
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>
      ) : (
        <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <FileText className="text-indigo-400 animate-pulse" size={20} />
              <div>
                <div className="text-sm font-medium text-slate-200">Parsing financial data...</div>
                <div className="text-xs text-slate-500">Detecting headers, formats, and structural balance</div>
              </div>
            </div>
            <button onClick={cancelParse} className="text-slate-500 hover:text-red-400 transition-colors">
              <X size={18} />
            </button>
          </div>
          <ProgressBar current={progress.current} total={progress.total} label="Processing records" color="indigo" />
        </div>
      )}

      {/* Multi-sheet Excel workbook switcher */}
      {sheetNames.length > 1 && (
        <div className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet size={16} className="text-emerald-400" />
            <span className="text-xs font-semibold text-slate-300">Workbook Sheets:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {sheetNames.map((sheet) => (
              <button
                key={sheet}
                onClick={() => switchSheet(sheet)}
                className={`px-3 py-1 text-xs rounded-lg font-medium transition-all ${
                  sheet === activeSheet
                    ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
                }`}
              >
                {sheet}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* FIE Project File Detected Banner */}
      {isProject && project && (
        <div className="bg-gradient-to-r from-indigo-900/40 via-purple-900/30 to-slate-900 border border-indigo-500/40 rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FolderOpen size={18} className="text-indigo-400" />
              <h4 className="text-sm font-bold text-slate-100">Financial Project: {project.name}</h4>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wide bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Pre-Mapped Project
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {project.companyCount} {project.companyCount === 1 ? 'entity' : 'entities'} ({project.companies.join(', ')}) · {project.periodCount} periods · Industry: {project.industry}
            </p>
          </div>
          <button
            onClick={handleAnalyze}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-all shadow-md shadow-indigo-600/30 whitespace-nowrap"
          >
            <Zap size={14} />
            <span>Open & Analyze Project</span>
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="text-red-400 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <div className="text-sm font-semibold text-red-400">Parsing Error</div>
            <div className="text-xs text-red-300 mt-1">{error}</div>
            <button
              onClick={reset}
              className="mt-2 text-xs text-red-400 hover:text-red-300 underline"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {qualityScore !== null && data && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quality Score */}
          <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-300 mb-4">Data Quality Score</h3>
            <div className="flex flex-col items-center gap-2">
              <HealthGauge score={qualityScore} />
              <p className="text-xs text-slate-500 text-center">
                {issues.length} issue{issues.length !== 1 ? 's' : ''} detected · {Object.keys(mapping).length} columns
                mapped
              </p>
            </div>
            <button
              onClick={reset}
              className="mt-4 w-full bg-slate-700 hover:bg-slate-600 text-slate-300 py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2"
            >
              <RefreshCw size={12} />
              Upload Different File
            </button>
          </div>

          {/* Issues */}
          <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 col-span-2">
            <h3 className="text-sm font-semibold text-slate-300 mb-3">Diagnosis Results</h3>
            {issues.length === 0 ? (
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 size={16} />
                <span className="text-sm">All checks passed — data looks great!</span>
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                {issues.map((iss, i) => (
                  <div key={i} className={`border rounded-lg p-3 flex items-start gap-3 ${severityColor[iss.severity]}`}>
                    <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                    <div className="flex-1 text-xs">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-bold">{iss.label}</span>
                        <Badge severity={iss.severity} />
                      </div>
                      <span className="opacity-80">{iss.message}</span>
                      {iss.suggestion && (
                        <div className="mt-1 text-sky-400">
                          <Info size={10} className="inline mr-1" />
                          {iss.suggestion}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Column Mapping Review */}
            {mappingReview && (
              <div className="mt-4">
                <h4 className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">
                  Column Mapping Review
                </h4>
                <div className="space-y-1 max-h-48 overflow-y-auto pr-2">
                  {mappingReview.columns.map((col, i) => (
                    <div
                      key={i}
                      className={`flex items-center gap-2 text-xs p-2 rounded ${
                        col.mapped ? 'bg-slate-700/50' : 'bg-slate-800/50'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full flex-shrink-0 ${
                          col.confidence >= 0.8
                            ? 'bg-emerald-400'
                            : col.confidence >= 0.5
                            ? 'bg-amber-400'
                            : 'bg-red-400'
                        }`}
                      />
                      <span className="text-slate-400 font-mono w-32 truncate">{col.canonical}</span>
                      <ChevronRight size={10} className="text-slate-600" />
                      {col.mapped ? (
                        <select
                          value={manualMapping[col.canonical] || col.mapped || ''}
                          onChange={(e) => handleManualMap(col.canonical, e.target.value)}
                          className="flex-1 bg-slate-800 border border-slate-600 rounded px-2 py-0.5 text-slate-200 text-xs"
                        >
                          <option value="">-- Select --</option>
                          {headers.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <select
                          value={manualMapping[col.canonical] || ''}
                          onChange={(e) => handleManualMap(col.canonical, e.target.value)}
                          className="flex-1 bg-slate-800 border border-slate-600 rounded px-2 py-0.5 text-slate-200 text-xs"
                        >
                          <option value="">-- Not Mapped --</option>
                          {headers.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      )}
                      <span className="text-slate-500 text-xs w-12 text-right">
                        {Math.round(col.confidence * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={issues.some((i) => i.severity === 'CRITICAL')}
              className="mt-4 w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-semibold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2"
            >
              <Zap size={16} />
              Run Full Analysis
            </button>
          </div>
        </div>
      )}

      {/* Preview Table */}
      {data && data.length > 0 && (
        <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-700 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-300">File Preview (first 8 rows)</h3>
            <span className="text-xs text-slate-500">
              {headers.length} columns · {data.length} total rows
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-700">
                  {headers.slice(0, 10).map((h) => (
                    <th key={h} className="px-3 py-2 text-left text-slate-400 font-medium whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.slice(0, 8).map((row, i) => (
                  <tr key={i} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                    {headers.slice(0, 10).map((h) => (
                      <td key={h} className="px-3 py-1.5 text-slate-300 font-mono whitespace-nowrap">
                        {String(row[h] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
