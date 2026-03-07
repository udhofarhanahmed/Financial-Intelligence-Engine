import React, { useState } from 'react';
import { Save, Upload, Download, RefreshCw, AlertTriangle } from 'lucide-react';
import { Toggle } from '../ui/Toggle';
import { useSettings } from '../../hooks/useSettings';
import { INDUSTRIES } from '../../constants/industries';
import { exportSettings, importSettings } from '../../utils/storage';

export function SettingsTab() {
  const { settings, updateSettings, updateWeight, resetSettings, importData, exportData } = useSettings();
  const [importError, setImportError] = useState<string | null>(null);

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
          alert('Settings imported successfully!');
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
              onChange={(v) => updateSettings({ showDemoData: v })}
              label="Show Demo Data"
              description="Display sample data when no files are uploaded."
            />
          </div>
        </div>
      </section>

      {/* Health Score Weights */}
      <section className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-6">
        <h3 className="text-lg font-bold text-slate-100 mb-4">Health Score Weights</h3>
        <p className="text-sm text-slate-400 mb-6">
          Adjust how much each category contributes to the overall 0-100 Health Score. Must sum to 1.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
          {Object.entries(settings.weights).map(([key, value]) => (
            <div key={key} className="flex items-center justify-between">
              <span className="text-sm text-slate-300 capitalize">{key}</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="1"
                  step="0.05"
                  value={value}
                  onChange={(e) => updateWeight(key as keyof typeof settings.weights, parseFloat(e.target.value))}
                  className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm text-slate-200 text-right outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-slate-700 flex justify-between items-center text-sm">
          <span className="text-slate-400">Total Weight:</span>
          <span
            className={`font-mono font-bold ${
              Object.values(settings.weights).reduce((a, b) => a + b, 0) === 1 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {Object.values(settings.weights).reduce((a, b) => a + b, 0).toFixed(2)}
          </span>
        </div>
      </section>

      {/* Data Management */}
      <section className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-6">
        <h3 className="text-lg font-bold text-slate-100 mb-4">Data Management</h3>
        <div className="flex flex-wrap gap-4">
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
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to reset all settings to default?')) {
                // resetSettings();
              }
            }}
            className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ml-auto"
          >
            <RefreshCw size={16} />
            Reset to Defaults
          </button>
        </div>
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
