import { useState, useCallback, useEffect } from 'react';
import { FinancialMetrics, RawDataRow, ColumnMapping } from '../types';
import { processDataset } from '../utils/financial';
import { applyMapping, autoMapColumns } from '../utils/mapping';
import { DEMO_DATA } from '../constants/demoData';
import { loadStorage, saveStorage } from '../utils/storage';
import { COLUMN_ALIASES } from '../constants/columnAliases';

export function useFinancialData(initialIndustry: string = 'default', showDemoData: boolean = true) {
  const [industry, setIndustry] = useState(initialIndustry);
  const [rawData, setRawData] = useState<RawDataRow[] | null>(null);
  const [metrics, setMetrics] = useState<FinancialMetrics[]>([]);
  const [usingDemo, setUsingDemo] = useState(true);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastUpload, setLastUpload] = useState<string | null>(null);

  // Load from storage on mount
  useEffect(() => {
    const storage = loadStorage();
    setIndustry(storage.settings.industry);
    setLastUpload(storage.lastUpload);
  }, []);

  const handleDataLoaded = useCallback(
    (data: RawDataRow[], newMapping: ColumnMapping) => {
      setIsProcessing(true);
      setMapping(newMapping);

      setTimeout(() => {
        const processed = processDataset(applyMapping(data, newMapping), newMapping, industry);
        setMetrics(processed);
        setRawData(data);
        setUsingDemo(false);
        setIsProcessing(false);

        // Save upload timestamp
        const timestamp = new Date().toISOString();
        setLastUpload(timestamp);
        saveStorage({ lastUpload: timestamp });
      }, 100);
    },
    [industry]
  );

  useEffect(() => {
    if (rawData && Object.keys(mapping).length > 0) {
      setIsProcessing(true);
      setTimeout(() => {
        const processed = processDataset(applyMapping(rawData, mapping), mapping, industry);
        setMetrics(processed);
        setIsProcessing(false);
      }, 100);
    } else if (showDemoData) {
      const demoMapping = Object.fromEntries(Object.keys(COLUMN_ALIASES).map((k) => [k, k]));
      const processed = processDataset(DEMO_DATA as RawDataRow[], demoMapping, industry);
      setMetrics(processed);
      setUsingDemo(true);
    } else {
      setMetrics([]);
      setUsingDemo(false);
    }
  }, [industry, rawData, mapping, showDemoData]);

  const clearData = useCallback(() => {
    setRawData(null);
    setMetrics([]);
    setMapping({});
    setUsingDemo(true);
    setLastUpload(null);
    saveStorage({ lastUpload: null });
  }, []);

  const effectiveRawData = rawData || (usingDemo ? DEMO_DATA as RawDataRow[] : []);
  const effectiveMapping = Object.keys(mapping).length > 0 ? mapping : Object.fromEntries(Object.keys(COLUMN_ALIASES).map((k) => [k, k]));

  return {
    industry,
    setIndustry,
    metrics,
    rawData: effectiveRawData,
    usingDemo,
    handleDataLoaded,
    mapping: effectiveMapping,
    isProcessing,
    lastUpload,
    clearData,
  };
}
