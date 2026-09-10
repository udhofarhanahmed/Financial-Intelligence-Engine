import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Stethoscope,
  BarChart3,
  AlertTriangle,
  Users,
  SlidersHorizontal,
  Download,
  Settings,
} from 'lucide-react';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardTab } from './components/tabs/DashboardTab';
import { DataDoctorTab } from './components/tabs/DataDoctorTab';
import { MetricsExplorerTab } from './components/tabs/MetricsExplorerTab';
import { RiskInsightsTab } from './components/tabs/RiskInsightsTab';
import { PeerComparisonTab } from './components/tabs/PeerComparisonTab';
import { ScenarioSandboxTab } from './components/tabs/ScenarioSandboxTab';
import { ReportsExportTab } from './components/tabs/ReportsExportTab';
import { SettingsTab } from './components/tabs/SettingsTab';
import { ToastContainer } from './components/ui/Toast';
import { KeyboardShortcuts } from './components/ui/KeyboardShortcuts';
import { OnboardingTour } from './components/ui/OnboardingTour';
import { useFinancialData } from './hooks/useFinancialData';
import { useSettings } from './hooks/useSettings';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useOnboarding } from './hooks/useOnboarding';
import { ToastMessage, SavedProject } from './types';
import { DEMO_DATA } from './constants/demoData';
import { COLUMN_ALIASES } from './constants/columnAliases';
import { MethodologyModal } from './components/ui/MethodologyModal';
import { ProjectsModal } from './components/ui/ProjectsModal';
import { getActiveProjectId, getSavedProjects, setActiveProjectId } from './utils/projects';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'doctor', label: 'Data Doctor', icon: Stethoscope },
  { id: 'metrics', label: 'Metrics Explorer', icon: BarChart3 },
  { id: 'risks', label: 'Risk Insights', icon: AlertTriangle },
  { id: 'peers', label: 'Peer Comparison', icon: Users },
  { id: 'scenarios', label: 'Scenario Sandbox', icon: SlidersHorizontal },
  { id: 'reports', label: 'Reports & Export', icon: Download },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showMethodology, setShowMethodology] = useState(false);
  const [showProjects, setShowProjects] = useState(false);
  const [activeProject, setActiveProject] = useState<SavedProject | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const { settings, updateSettings, resetSettings, importData, exportData } = useSettings();
  const {
    rawData,
    metrics,
    mapping,
    industry,
    setIndustry,
    usingDemo,
    isProcessing,
    handleDataLoaded,
    clearData,
    loadDemoData,
  } = useFinancialData(settings.industry, settings.showDemoData, settings.weights);

  const { state: onboardingState, steps: onboardingSteps, next: nextOnboarding, skip: skipOnboarding, isComplete: onboardingComplete, isDismissed: onboardingDismissed } = useOnboarding();

  const addToast = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleLoadProject = useCallback((proj: SavedProject) => {
    setActiveProject(proj);
    setActiveProjectId(proj.id);
    handleDataLoaded(proj.rawData, proj.mapping, proj.industry);
    setIndustry(proj.industry);
    updateSettings({ industry: proj.industry });
    addToast(`Loaded analysis project: ${proj.name}`, 'success');
    setActiveTab('dashboard');
  }, [handleDataLoaded, setIndustry, updateSettings, addToast]);

  // Restore active project on mount and keep in sync
  useEffect(() => {
    const syncActive = () => {
      const activeId = getActiveProjectId();
      if (activeId) {
        const list = getSavedProjects();
        const found = list.find((p) => p.id === activeId);
        setActiveProject(found || null);
      } else {
        setActiveProject(null);
      }
    };

    syncActive();
    window.addEventListener('fie_projects_updated', syncActive);
    return () => window.removeEventListener('fie_projects_updated', syncActive);
  }, []);

  // Handle custom navigation events
  useEffect(() => {
    const handleNav = (e: CustomEvent<{ tab: string }>) => {
      if (TABS.find((t) => t.id === e.detail.tab)) {
        setActiveTab(e.detail.tab);
      }
    };
    window.addEventListener('navigate' as any, handleNav);
    return () => window.removeEventListener('navigate' as any, handleNav);
  }, []);

  useKeyboardShortcuts({
    onDashboard: () => setActiveTab('dashboard'),
    onDataDoctor: () => setActiveTab('doctor'),
    onMetrics: () => setActiveTab('metrics'),
    onRisks: () => setActiveTab('risks'),
    onPeers: () => setActiveTab('peers'),
    onScenarios: () => setActiveTab('scenarios'),
    onAdvanced: () => {}, // Not implemented yet
    onReports: () => setActiveTab('reports'),
    onSettings: () => setActiveTab('settings'),
    onSearch: () => {
      setActiveTab('metrics');
      setTimeout(() => document.querySelector<HTMLInputElement>('input[placeholder="Search metrics…"]')?.focus(), 100);
    },
    onHelp: () => setShowShortcuts(true),
    onUpload: () => {
      setActiveTab('doctor');
      setTimeout(() => document.querySelector<HTMLInputElement>('input[type="file"]')?.click(), 100);
    },
    onExport: () => setActiveTab('reports'),
    onRefresh: () => window.location.reload(),
    onToggleSidebar: () => setSidebarOpen((s) => !s),
  });

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardTab metrics={metrics} industry={industry} isLoading={isProcessing} />;
      case 'doctor':
        return (
          <DataDoctorTab
            onDataLoaded={(data, map, ind) => {
              handleDataLoaded(data, map, ind);
              addToast('Data successfully loaded and mapped', 'success');
              setActiveTab('dashboard');
            }}
            onLoadDemoData={() => {
              loadDemoData();
              updateSettings({ showDemoData: true });
              addToast('Demo dataset loaded', 'success');
              setActiveTab('dashboard');
            }}
            onLoadProject={handleLoadProject}
          />
        );
      case 'metrics':
        return <MetricsExplorerTab metrics={metrics} />;
      case 'risks':
        return <RiskInsightsTab metrics={metrics} />;
      case 'peers':
        return <PeerComparisonTab metrics={metrics} />;
      case 'scenarios':
        return <ScenarioSandboxTab rawData={rawData} mapping={mapping} industry={industry} />;
      case 'reports':
        return <ReportsExportTab metrics={metrics} industry={industry} />;
      case 'settings':
        return (
          <SettingsTab
            settings={settings}
            updateSettings={updateSettings}
            resetSettings={resetSettings}
            importData={importData}
            exportData={exportData}
            onClearData={clearData}
            onLoadDemoData={loadDemoData}
            usingDemo={usingDemo}
          />
        );
      default:
        return <DashboardTab metrics={metrics} industry={industry} isLoading={isProcessing} />;
    }
  };

  return (
    <>
      <AppLayout
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        industry={industry}
        setIndustry={(ind) => {
          setIndustry(ind);
          updateSettings({ industry: ind });
          addToast(`Industry changed to ${ind}`, 'info');
        }}
        metrics={metrics}
        usingDemo={usingDemo}
        tabs={TABS}
        isProcessing={isProcessing}
        toasts={toasts}
        dismissToast={dismissToast}
        activeProject={activeProject}
        onOpenMethodology={() => setShowMethodology(true)}
        onOpenProjects={() => setShowProjects(true)}
      >
        {renderTab()}
      </AppLayout>

      {/* Methodology & Standards Documentation Modal */}
      <MethodologyModal
        isOpen={showMethodology}
        onClose={() => setShowMethodology(false)}
      />

      {/* Projects Persistence Management Modal */}
      <ProjectsModal
        isOpen={showProjects}
        onClose={() => setShowProjects(false)}
        currentRawData={rawData}
        currentMapping={mapping}
        currentIndustry={industry}
        activeProject={activeProject}
        onLoadProject={handleLoadProject}
      />

      {isProcessing && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-xl p-6 flex items-center gap-4">
            <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-slate-200">Processing data...</span>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <KeyboardShortcuts isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />

      {!onboardingComplete && !onboardingDismissed && (
        <OnboardingTour
          step={onboardingState.currentStep}
          totalSteps={onboardingSteps.length}
          title={onboardingSteps[onboardingState.currentStep].title}
          description={onboardingSteps[onboardingState.currentStep].description}
          onNext={() => {
            if (onboardingState.currentStep === 1) setActiveTab('doctor');
            if (onboardingState.currentStep === 2) setActiveTab('dashboard');
            if (onboardingState.currentStep === 3) setActiveTab('metrics');
            if (onboardingState.currentStep === 4) setActiveTab('reports');
            nextOnboarding();
          }}
          onSkip={skipOnboarding}
        />
      )}
    </>
  );
}

export default App;
