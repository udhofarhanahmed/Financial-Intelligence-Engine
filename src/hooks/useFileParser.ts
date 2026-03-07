import { useState, useCallback, useRef } from 'react';
import { RawDataRow, ParseStatus, ParseProgress } from '../types';

interface UseFileParserReturn {
  status: ParseStatus;
  progress: ParseProgress;
  data: RawDataRow[] | null;
  headers: string[];
  error: string | null;
  parseFile: (file: File) => void;
  cancelParse: () => void;
  reset: () => void;
}

export function useFileParser(): UseFileParserReturn {
  const [status, setStatus] = useState<ParseStatus>('idle');
  const [progress, setProgress] = useState<ParseProgress>({ current: 0, total: 0 });
  const [data, setData] = useState<RawDataRow[] | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef<string>('');

  const initWorker = useCallback(() => {
    if (!workerRef.current) {
      workerRef.current = new Worker(new URL('../workers/parseWorker.ts', import.meta.url), {
        type: 'module',
      });

      workerRef.current.onmessage = (e) => {
        const { id, type, success, data, meta, error: err, progress: prog } = e.data;

        if (id !== requestIdRef.current) return;

        if (type === 'PROGRESS') {
          setProgress({ current: Math.round(prog * 100), total: 100 });
        } else if (type === 'COMPLETE' && success) {
          setStatus('complete');
          setProgress({ current: 100, total: 100 });
          setData(data as RawDataRow[]);
          setHeaders(meta?.fields || []);
          setError(null);
        } else if (type === 'ERROR') {
          setStatus('error');
          setError(err || 'Unknown parsing error');
        }
      };
    }
  }, []);

  const parseFile = useCallback((file: File) => {
    initWorker();
    setStatus('parsing');
    setProgress({ current: 0, total: 100 });
    setError(null);
    setData(null);
    setHeaders([]);

    requestIdRef.current = `parse-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    workerRef.current?.postMessage({
      type: 'PARSE_FILE',
      file,
      id: requestIdRef.current,
    });
  }, [initWorker]);

  const cancelParse = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setStatus('cancelled');
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setProgress({ current: 0, total: 0 });
    setData(null);
    setHeaders([]);
    setError(null);
  }, []);

  return { status, progress, data, headers, error, parseFile, cancelParse, reset };
}
