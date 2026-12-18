import { useState, useCallback, useRef } from 'react';
import { RawDataRow, ParseStatus, ParseProgress, SavedProject } from '../types';
import type { ParseFileResult } from '../utils/fileParser';

interface UseFileParserReturn {
  status: ParseStatus;
  progress: ParseProgress;
  data: RawDataRow[] | null;
  headers: string[];
  error: string | null;
  isProject: boolean;
  project: SavedProject | null;
  sheetNames: string[];
  activeSheet: string | null;
  currentFile: File | null;
  parseFile: (file: File, sheetName?: string) => Promise<ParseFileResult | null>;
  switchSheet: (sheetName: string) => Promise<void>;
  cancelParse: () => void;
  reset: () => void;
}

export function useFileParser(): UseFileParserReturn {
  const [status, setStatus] = useState<ParseStatus>('idle');
  const [progress, setProgress] = useState<ParseProgress>({ current: 0, total: 100 });
  const [data, setData] = useState<RawDataRow[] | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isProject, setIsProject] = useState(false);
  const [project, setProject] = useState<SavedProject | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [activeSheet, setActiveSheet] = useState<string | null>(null);
  const [currentFile, setCurrentFile] = useState<File | null>(null);

  const isCancelledRef = useRef(false);

  const parseFile = useCallback(
    async (file: File, targetSheet?: string): Promise<ParseFileResult | null> => {
      isCancelledRef.current = false;
      setStatus('parsing');
      setProgress({ current: 15, total: 100 });
      setError(null);
      setCurrentFile(file);

      try {
        const { parseFinancialFile } = await import('../utils/fileParser');
        const result = await parseFinancialFile(file, targetSheet, (ratio) => {
          if (!isCancelledRef.current) {
            setProgress({ current: Math.round(ratio * 100), total: 100 });
          }
        });

        if (isCancelledRef.current) {
          setStatus('cancelled');
          return null;
        }

        setStatus('complete');
        setProgress({ current: 100, total: 100 });
        setData(result.data);
        setHeaders(result.headers);
        setSheetNames(result.sheetNames || []);
        setActiveSheet(result.activeSheet || null);
        setIsProject(!!result.isProject);
        setProject(result.project || null);
        setError(null);
        return result;
      } catch (err: any) {
        if (!isCancelledRef.current) {
          setStatus('error');
          setError(err.message || 'Failed to parse file. Please check format and try again.');
        }
        return null;
      }
    },
    []
  );

  const switchSheet = useCallback(
    async (sheetName: string) => {
      if (!currentFile) return;
      await parseFile(currentFile, sheetName);
    },
    [currentFile, parseFile]
  );

  const cancelParse = useCallback(() => {
    isCancelledRef.current = true;
    setStatus('cancelled');
  }, []);

  const reset = useCallback(() => {
    isCancelledRef.current = false;
    setStatus('idle');
    setProgress({ current: 0, total: 100 });
    setData(null);
    setHeaders([]);
    setError(null);
    setIsProject(false);
    setProject(null);
    setSheetNames([]);
    setActiveSheet(null);
    setCurrentFile(null);
  }, []);

  return {
    status,
    progress,
    data,
    headers,
    error,
    isProject,
    project,
    sheetNames,
    activeSheet,
    currentFile,
    parseFile,
    switchSheet,
    cancelParse,
    reset,
  };
}
