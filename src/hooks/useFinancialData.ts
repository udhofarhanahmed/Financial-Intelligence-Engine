import { useState, useCallback, useEffect } from 'react';
import { FinancialMetrics, RawDataRow, ColumnMapping, MetricWeights } from '../types';
import { processDatasetBatch } from '../utils/financial';
import { applyMapping, autoMapColumns } from '../utils/mapping';
import { DEMO_DATA } from '../constants/demoData';
import { loadStorage, saveStorage } from '../utils/storage';
import { COLUMN_ALIASES } from '../constants/columnAliases';

export function useFinancialData(
  initialIndustry: string = 'default',
  showDemoData: boolean = true,
  customWeights?: MetricWeights
) {
  const [industry, setIndustry] = useState(initialIndustry);
  const [rawData, setRawData] = useState<RawDataRow[] | null>(null);
  const [metrics, setMetrics] = useState<FinancialMetrics[]>([]);
  const [usingDemo, setUsingDemo] = useState(showDemoData);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastUpload, setLastUpload] = useState<string | null>(null);

  // Load from storage on mount
  useEffect(() => {
    const storage = loadStorage();
    if (storage.settings?.industry) {
      setIndustry(storage.settings.industry);
    }
    setLastUpload(storage.lastUpload);
  }, []);

  const handleDataLoaded = useCallback(
    (data: RawDataRow[], newMapping: ColumnMapping, industryOverride?: string) => {
      setIsProcessing(true);
      setMapping(newMapping);
      const effectiveIndustry = industryOverride || industry;
      if (industryOverride) {
        setIndustry(industryOverride);
      }

      setTimeout(() => {
        const processed = processDatasetBatch(applyMapping(data, newMapping), newMapping, effectiveIndustry, 100, customWeights);
        setMetrics(processed);
        setRawData(data);
        setUsingDemo(false);
        setIsProcessing(false);

        // Save upload timestamp
        const timestamp = new Date().toISOString();
        setLastUpload(timestamp);
        saveStorage({ lastUpload: timestamp });
      }, 50);
    },
    [industry, customWeights]
  );

  useEffect(() => {
    if (rawData && Object.keys(mapping).length > 0) {
      setIsProcessing(true);
      setTimeout(() => {
        const processed = processDatasetBatch(applyMapping(rawData, mapping), mapping, industry, 100, customWeights);
        setMetrics(processed);
        setIsProcessing(false);
      }, 50);
    } else if (showDemoData) {
      const demoMapping = Object.fromEntries(Object.keys(COLUMN_ALIASES).map((k) => [k, k]));
      const processed = processDatasetBatch(DEMO_DATA as RawDataRow[], demoMapping, industry, 100, customWeights);
      setMetrics(processed);
      setUsingDemo(true);
    } else {
      setMetrics([]);
      setUsingDemo(false);
    }
  }, [industry, rawData, mapping, showDemoData, customWeights]);

  const loadDemoData = useCallback(() => {
    setRawData(null);
    setMapping({});
    const demoMapping = Object.fromEntries(Object.keys(COLUMN_ALIASES).map((k) => [k, k]));
    const processed = processDatasetBatch(DEMO_DATA as RawDataRow[], demoMapping, industry, 100, customWeights);
    setMetrics(processed);
    setUsingDemo(true);
  }, [industry, customWeights]);

  const clearData = useCallback(() => {
    setRawData(null);
    setMetrics([]);
    setMapping({});
    setUsingDemo(false);
    setLastUpload(null);
    saveStorage({ lastUpload: null });
  }, []);

  const isDemoActive = !rawData && usingDemo && showDemoData;
  const effectiveRawData = rawData || (isDemoActive ? (DEMO_DATA as RawDataRow[]) : []);
  const effectiveMapping =
    Object.keys(mapping).length > 0
      ? mapping
      : isDemoActive
      ? Object.fromEntries(Object.keys(COLUMN_ALIASES).map((k) => [k, k]))
      : {};

  return {
    industry,
    setIndustry,
    metrics,
    rawData: effectiveRawData,
    usingDemo: isDemoActive,
    handleDataLoaded,
    mapping: effectiveMapping,
    isProcessing,
    lastUpload,
    clearData,
    loadDemoData,
  };
}
