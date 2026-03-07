import { useState, useEffect, useCallback } from 'react';
import { UserSettings, MetricWeights, IndustryThresholds } from '../types';
import { loadStorage, saveSettings, getDefaultSettings, getThresholds, saveThresholds } from '../utils/storage';
import { INDUSTRIES } from '../constants/industries';

export function useSettings() {
  const [settings, setSettingsState] = useState<UserSettings>(getDefaultSettings());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const storage = loadStorage();
    setSettingsState(storage.settings);
    setLoaded(true);
  }, []);

  const updateSettings = useCallback((newSettings: Partial<UserSettings>) => {
    setSettingsState((prev) => {
      const updated = { ...prev, ...newSettings };
      saveSettings(newSettings);
      return updated;
    });
  }, []);

  const updateWeight = useCallback((key: keyof MetricWeights, value: number) => {
    setSettingsState((prev) => {
      const updatedWeights = { ...prev.weights, [key]: value };
      const updated = { ...prev, weights: updatedWeights };
      saveSettings({ weights: updatedWeights });
      return updated;
    });
  }, []);

  const updateThreshold = useCallback((industryKey: string, thresholds: IndustryThresholds) => {
    saveThresholds(industryKey, thresholds);
    setSettingsState((prev) => ({
      ...prev,
      customThresholds: {
        ...prev.customThresholds,
        [industryKey]: thresholds,
      },
    }));
  }, []);

  const resetSettings = useCallback(() => {
    const defaultSettings = getDefaultSettings();
    saveSettings(defaultSettings);
    setSettingsState(defaultSettings);
  }, []);

  const exportData = useCallback(() => {
    const storage = loadStorage();
    const blob = new Blob([JSON.stringify(storage, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fie_settings_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const importData = useCallback((json: string): boolean => {
    try {
      const data = JSON.parse(json);
      saveSettings(data.settings || {});
      setSettingsState((prev) => ({ ...prev, ...data.settings }));
      return true;
    } catch (e) {
      return false;
    }
  }, []);

  return {
    settings,
    loaded,
    updateSettings,
    updateWeight,
    updateThreshold,
    resetSettings,
    exportData,
    importData,
  };
}
