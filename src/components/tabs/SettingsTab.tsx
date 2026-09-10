import React, { useState } from 'react';
import { Save, Upload, Download, RefreshCw, AlertTriangle, CheckCircle2, Database } from 'lucide-react';
import { Toggle } from '../ui/Toggle';
import { useSettings } from '../../hooks/useSettings';
import { INDUSTRIES } from '../../constants/industries';
import { UserSettings } from '../../types';

interface SettingsTabProps {
  settings?: UserSettings;
  updateSettings?: (newSettings: Partial<UserSettings>) => void;
  resetSettings?: () => void;
  importData?: (json: string) => boolean;
  exportData?: () => void;
  onClearData?: () => void;
  onLoadDemoData?: () => void;
  usingDemo?: boolean;
}

export function SettingsTab(props: SettingsTabProps) {
  const fallback = useSettings();
  const settings = props.settings ?? fallback.settings;
  const updateSettings = props.updateSettings ?? fallback.updateSettings;
  const resetSettings = props.resetSettings ?? fallback.resetSettings;
  const importData = props.importData ?? fallback.importData;
  const exportData = props.exportData ?? fallback.exportData;

  const [importError, setImportError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const imported = importData(content);
        if (imported) {
          setImportError(null);
          setSuccessMessage('Settings imported successfully!');
          setTimeout(() => setSuccessMessage(null), 4000);
        } else {
          setImportError('Invalid settings file format.');
        }
      } catch (err) {
        setImportError('Failed to parse settings file.');
      }
    };
    reader.readAsText(file);
  };

  const handleExport = () => {
    exportData();
  };

  const handleReset = () => {
    resetSettings();
    setSuccessMessage('Settings reset to defaults.');
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* General Settings */}
      <section className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-6">
        <h3 className="text-lg font-bold text-slate-100 mb-4">General Preferences</h3>
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Default Industry</label>
              <select
                value={settings.industry}
                onChange={(e) => updateSettings({ industry: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500"
              >
                {Object.entries(INDUSTRIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 mt-1">Sets the default thresholds for risk analysis.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Theme</label>
              <select
                value={settings.theme}
                onChange={(e) => updateSettings({ theme: e.target.value as 'dark' | 'light' | 'system' })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500"
              >
                <option value="dark">Dark (Recommended)</option>
                <option value="light">Light</option>
                <option value="system">System Default</option>
              </select>
              <p className="text-xs text-slate-500 mt-1">
                {settings.theme === 'light' ? 'Light theme active' : settings.theme === 'system' ? 'Adapts to your operating system' : 'Dark theme active'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-700 space-y-4">
            <Toggle
              enabled={settings.autoMapColumns ?? true}
              onChange={(v) => updateSettings({ autoMapColumns: v })}
              label="Auto-map CSV Columns"
              description="Automatically attempt to match uploaded CSV headers to financial metrics."
            />
            <Toggle
              enabled={settings.showDemoData ?? true}
              onChange={(v) => {
                updateSettings({ showDemoData: v });
                if (v && props.onLoadDemoData) {
                  props.onLoadDemoData();
                } else if (!v && props.onClearData) {
                  props.onClearData();
                }
              }}
              label="Show Demo Data"
              description="Display sample financial data when no custom files are uploaded."
            />
          </div>
        </div>
      </section>

      {/* Data Management */}
      <section className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-6">
        <h3 className="text-lg font-bold text-slate-100 mb-4">Data & State Management</h3>
        <div className="flex flex-wrap gap-4 items-center">
          <button
            onClick={handleExport}
            className="bg-slate-700 hover:bg-slate-600 text-slate-200 px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2"
          >
            <Download size={16} />
            Export Settings
          </button>
          <label className="bg-slate-700 hover:bg-slate-600 text-slate-200 px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer">
            <Upload size={16} />
            Import Settings
            <input type="file" accept=".json" className="hidden" onChange={handleImport} />
          </label>
          {props.onLoadDemoData && !props.usingDemo && (
            <button
              onClick={() => {
                props.onLoadDemoData?.();
                updateSettings({ showDemoData: true });
                setSuccessMessage('Loaded demo financial dataset.');
                setTimeout(() => setSuccessMessage(null), 3000);
              }}
              className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2"
            >
              <Database size={16} />
              Load Demo Data
            </button>
          )}
          {props.onClearData && (
            <button
              onClick={() => {
                props.onClearData?.();
                setSuccessMessage('Cleared all loaded data.');
                setTimeout(() => setSuccessMessage(null), 3000);
              }}
              className="bg-slate-700 hover:bg-slate-600 text-slate-300 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
            >
              Clear Current Data
            </button>
          )}
          <button
            onClick={handleReset}
            className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ml-auto"
          >
            <RefreshCw size={16} />
            Reset to Defaults
          </button>
        </div>
        {successMessage && (
          <div className="mt-4 flex items-center gap-2 text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-lg">
            <CheckCircle2 size={16} />
            {successMessage}
          </div>
        )}
        {importError && (
          <div className="mt-4 flex items-center gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/30 p-3 rounded-lg">
            <AlertTriangle size={16} />
            {importError}
          </div>
        )}
      </section>
    </div>
  );
}
