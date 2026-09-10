import { useState, useEffect, useCallback } from 'react';
import { UserSettings, MetricWeights, IndustryThresholds } from '../types';
import { loadStorage, saveSettings, getDefaultSettings, getThresholds, saveThresholds } from '../utils/storage';
import { INDUSTRIES } from '../constants/industries';

export function applyTheme(theme: 'dark' | 'light' | 'system') {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  if (isDark) {
    root.classList.remove('light');
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.classList.add('light');
    root.style.colorScheme = 'light';
  }
}

export function useSettings() {
  const [settings, setSettingsState] = useState<UserSettings>(() => loadStorage().settings);
  const [loaded, setLoaded] = useState(true);

  // Apply theme immediately on change
  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);

  // If system theme is selected, listen for OS theme preference changes
  useEffect(() => {
    if (settings.theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => {
      applyTheme('system');
    };
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [settings.theme]);

  // Sync settings across components or window tabs
  useEffect(() => {
    const handleSync = () => {
      const stored = loadStorage().settings;
      setSettingsState(stored);
      applyTheme(stored.theme);
    };

    window.addEventListener('storage', handleSync);
    window.addEventListener('fie_settings_updated', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('fie_settings_updated', handleSync);
    };
  }, []);

  const updateSettings = useCallback((newSettings: Partial<UserSettings>) => {
    setSettingsState((prev) => {
      const updated = { ...prev, ...newSettings };
      saveSettings(newSettings);
      if (newSettings.theme) {
        applyTheme(newSettings.theme);
      }
      return updated;
    });
    window.dispatchEvent(new CustomEvent('fie_settings_updated', { detail: newSettings }));
  }, []);

  const updateWeight = useCallback((key: keyof MetricWeights, value: number) => {
    setSettingsState((prev) => {
      const updatedWeights = { ...prev.weights, [key]: value };
      const updated = { ...prev, weights: updatedWeights };
      saveSettings({ weights: updatedWeights });
      return updated;
    });
    window.dispatchEvent(new CustomEvent('fie_settings_updated', { detail: { weights: { [key]: value } } }));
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
    window.dispatchEvent(new CustomEvent('fie_settings_updated', { detail: {} }));
  }, []);

  const resetSettings = useCallback(() => {
    const defaultSettings = getDefaultSettings();
    saveSettings(defaultSettings);
    setSettingsState(defaultSettings);
    applyTheme(defaultSettings.theme);
    window.dispatchEvent(new CustomEvent('fie_settings_updated', { detail: defaultSettings }));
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
      const newSettings = data.settings || {};
      saveSettings(newSettings);
      setSettingsState((prev) => {
        const updated = { ...prev, ...newSettings };
        if (updated.theme) {
          applyTheme(updated.theme);
        }
        return updated;
      });
      window.dispatchEvent(new CustomEvent('fie_settings_updated', { detail: newSettings }));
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

