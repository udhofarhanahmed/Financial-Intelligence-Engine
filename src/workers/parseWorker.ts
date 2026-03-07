/// <reference lib="webworker" />
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

interface ParseMessage {
  type: 'PARSE_FILE';
  file: File;
  id: string;
}

interface ParseResult {
  id: string;
  type: 'PROGRESS' | 'COMPLETE' | 'ERROR';
  success?: boolean;
  data?: any[];
  meta?: { fields: string[] };
  error?: string;
  progress?: number;
}

self.onmessage = async (e: MessageEvent<ParseMessage>) => {
  const { type, file, id } = e.data;

  if (type === 'PARSE_FILE') {
    const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');

    if (isExcel) {
      try {
        self.postMessage({ id, type: 'PROGRESS', progress: 0.1, success: true } as ParseResult);
        
        const arrayBuffer = await file.arrayBuffer();
        
        self.postMessage({ id, type: 'PROGRESS', progress: 0.3, success: true } as ParseResult);
        await new Promise(resolve => setTimeout(resolve, 10)); // Yield to event loop
        
        // Read only sheet names first to save memory
        const workbookMeta = XLSX.read(arrayBuffer, { type: 'array', bookSheets: true });
        const firstSheetName = workbookMeta.SheetNames[0];
        
        self.postMessage({ id, type: 'PROGRESS', progress: 0.5, success: true } as ParseResult);
        await new Promise(resolve => setTimeout(resolve, 10)); // Yield to event loop
        
        // Read only the first sheet, use dense mode for memory efficiency
        const workbook = XLSX.read(arrayBuffer, { 
          type: 'array', 
          sheets: firstSheetName,
          dense: true 
        });
        const worksheet = workbook.Sheets[firstSheetName];
        
        self.postMessage({ id, type: 'PROGRESS', progress: 0.7, success: true } as ParseResult);
        await new Promise(resolve => setTimeout(resolve, 10)); // Yield to event loop
        
        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
        
        self.postMessage({ id, type: 'PROGRESS', progress: 0.9, success: true } as ParseResult);
        await new Promise(resolve => setTimeout(resolve, 10)); // Yield to event loop
        
        // Get headers
        const headers = jsonData.length > 0 ? Object.keys(jsonData[0] as object) : [];
        
        self.postMessage({
          id,
          type: 'COMPLETE',
          success: true,
          data: jsonData,
          meta: { fields: headers },
        } as ParseResult);
      } catch (error: any) {
        self.postMessage({
          id,
          type: 'ERROR',
          success: false,
          error: error.message || 'Failed to parse Excel file',
        } as ParseResult);
      }
    } else {
      const accumulatedData: any[] = [];
      let lastProgress = 0;
      let finalMeta: any = null;

      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: false,
        worker: false, // We're already in a worker
        chunk: (results: any, parser: any) => {
          accumulatedData.push(...results.data);
          if (!finalMeta) finalMeta = results.meta;
          
          // Send progress updates, throttle to avoid flooding
          const currentProgress = results.meta.cursor / file.size;
          if (currentProgress - lastProgress > 0.05) {
            lastProgress = currentProgress;
            self.postMessage({
              id,
              type: 'PROGRESS',
              progress: currentProgress,
              success: true,
            } as ParseResult);
          }
        },
        complete: (results: any) => {
          self.postMessage({
            id,
            type: 'COMPLETE',
            success: true,
            data: accumulatedData,
            meta: finalMeta || results.meta,
          } as ParseResult);
        },
        error: (error: Error) => {
          self.postMessage({
            id,
            type: 'ERROR',
            success: false,
            error: error.message,
          } as ParseResult);
        },
      });
    }
  }
};

export {};
