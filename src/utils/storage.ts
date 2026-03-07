import { UserSettings, StorageData, IndustryThresholds } from '../types';
import { INDUSTRIES } from '../constants/industries';

const STORAGE_KEY = 'fie_storage_v1';

const DEFAULT_WEIGHTS = {
  liquidity: 0.20,
  profitability: 0.25,
  solvency: 0.25,
  efficiency: 0.15,
  growth: 0.15,
};

export function getDefaultSettings(): UserSettings {
  return {
    industry: 'default',
    theme: 'dark',
    sidebarOpen: true,
    customThresholds: {},
    weights: DEFAULT_WEIGHTS,
    currency: 'USD',
    notifications: true,
    autoMapColumns: true,
    showDemoData: true,
  };
}

export function loadStorage(): StorageData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        settings: { ...getDefaultSettings(), ...parsed.settings },
        lastUpload: parsed.lastUpload || null,
        savedScenarios: parsed.savedScenarios || [],
        version: parsed.version || '3.1.0',
      };
    }
  } catch (e) {
    console.error('Failed to load storage:', e);
  }

  return {
    settings: getDefaultSettings(),
    lastUpload: null,
    savedScenarios: [],
    version: '3.1.0',
  };
}

export function saveStorage(data: Partial<StorageData>): void {
  try {
    const current = loadStorage();
    const updated = { ...current, ...data };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save storage:', e);
  }
}

export function saveSettings(settings: Partial<UserSettings>): void {
  saveStorage({ settings: { ...loadStorage().settings, ...settings } });
}

export function getThresholds(industryKey: string) {
  const storage = loadStorage();
  const custom = storage.settings.customThresholds[industryKey];
  if (custom) return custom;
  return INDUSTRIES[industryKey]?.thresholds || INDUSTRIES.default.thresholds;
}

export function saveThresholds(industryKey: string, thresholds: IndustryThresholds): void {
  const storage = loadStorage();
  saveSettings({
    customThresholds: {
      ...storage.settings.customThresholds,
      [industryKey]: thresholds,
    },
  });
}

export function resetThresholds(industryKey: string): void {
  const storage = loadStorage();
  const { [industryKey]: removed, ...rest } = storage.settings.customThresholds;
  saveSettings({ customThresholds: rest });
}

export function clearAllStorage(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function exportSettings(): string {
  const data = loadStorage();
  return JSON.stringify(data, null, 2);
}

export function importSettings(json: string): boolean {
  try {
    const data = JSON.parse(json);
    saveStorage(data);
    return true;
  } catch (e) {
    console.error('Failed to import settings:', e);
    return false;
  }
}
