import { useEffect, useCallback } from 'react';
import { setupKeyboardShortcuts } from '../utils/shortcuts';

interface UseKeyboardShortcutsOptions {
  onDashboard: () => void;
  onDataDoctor: () => void;
  onMetrics: () => void;
  onRisks: () => void;
  onPeers: () => void;
  onScenarios: () => void;
  onAdvanced: () => void;
  onReports: () => void;
  onSettings: () => void;
  onSearch: () => void;
  onHelp: () => void;
  onUpload: () => void;
  onExport: () => void;
  onRefresh: () => void;
  onToggleSidebar: () => void;
}

export function useKeyboardShortcuts({
  onDashboard,
  onDataDoctor,
  onMetrics,
  onRisks,
  onPeers,
  onScenarios,
  onAdvanced,
  onReports,
  onSettings,
  onSearch,
  onHelp,
  onUpload,
  onExport,
  onRefresh,
  onToggleSidebar,
}: UseKeyboardShortcutsOptions) {
  const handlers = useCallback(
    () => ({
      'g d': onDashboard,
      'g f': onDataDoctor,
      'g m': onMetrics,
      'g r': onRisks,
      'g p': onPeers,
      'g s': onScenarios,
      'g a': onAdvanced,
      'g e': onReports,
      'g t': onSettings,
      '/': onSearch,
      '?': onHelp,
      u: onUpload,
      e: onExport,
      r: onRefresh,
      h: onToggleSidebar,
    }),
    [
      onDashboard,
      onDataDoctor,
      onMetrics,
      onRisks,
      onPeers,
      onScenarios,
      onAdvanced,
      onReports,
      onSettings,
      onSearch,
      onHelp,
      onUpload,
      onExport,
      onRefresh,
      onToggleSidebar,
    ]
  );

  useEffect(() => {
    const cleanup = setupKeyboardShortcuts(handlers());
    return cleanup;
  }, [handlers]);
}
