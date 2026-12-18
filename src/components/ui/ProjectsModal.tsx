import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  FolderOpen,
  Save,
  Trash2,
  Download,
  Upload,
  Plus,
  Check,
  Search,
  Copy,
  FileText,
  Clock,
  Building,
  Calendar,
  AlertCircle,
  FileSpreadsheet,
  Edit2,
  HardDrive,
  RefreshCw,
} from 'lucide-react';
import { SavedProject, RawDataRow, ColumnMapping } from '../../types';
import {
  getSavedProjects,
  saveProject,
  deleteProject,
  clearAllProjects,
  duplicateProject,
  renameProject,
  exportProjectFile,
  exportAllProjectsBackup,
  parseProjectFile,
  getActiveProjectId,
  setActiveProjectId,
  syncProjectsFromIndexedDB,
} from '../../utils/projects';
import { autoMapColumns } from '../../utils/mapping';

interface ProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRawData: RawDataRow[];
  currentMapping: ColumnMapping;
  currentIndustry: string;
  onLoadProject: (project: SavedProject) => void;
  activeProject?: SavedProject | null;
}

export function ProjectsModal({
  isOpen,
  onClose,
  currentRawData,
  currentMapping,
  currentIndustry,
  onLoadProject,
  activeProject,
}: ProjectsModalProps) {
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectNotes, setNewProjectNotes] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshList = async () => {
    // Read synchronous cache first
    setProjects(getSavedProjects());
    // Also sync from IndexedDB
    try {
      const dbProjects = await syncProjectsFromIndexedDB();
      setProjects(dbProjects);
    } catch {
      // Ignore fallback
    }
  };

  useEffect(() => {
    if (isOpen) {
      refreshList();
      setErrorMsg(null);
      setSaveSuccess(false);
      setDeletingId(null);
      setConfirmClearAll(false);

      // Pre-fill suggested name
      if (activeProject) {
        setNewProjectName(activeProject.name);
        setNewProjectNotes(activeProject.notes || '');
      } else if (currentRawData && currentRawData.length > 0) {
        const companyCol = currentMapping.company || 'company';
        const firstCompany = currentRawData[0]?.[companyCol];
        const defaultName = firstCompany
          ? `${firstCompany} Financial Model`
          : `Analysis Workspace ${new Date().toLocaleDateString()}`;
        setNewProjectName(defaultName);
      }
    }
  }, [isOpen, activeProject, currentRawData, currentMapping]);

  // Listen for storage updates
  useEffect(() => {
    const handleUpdate = () => refreshList();
    window.addEventListener('fie_projects_updated', handleUpdate);
    return () => window.removeEventListener('fie_projects_updated', handleUpdate);
  }, []);

  if (!isOpen) return null;

  const handleSave = (saveAsNew: boolean = false) => {
    if (!newProjectName.trim()) {
      setErrorMsg('Please enter a project name.');
      return;
    }
    if (!currentRawData || currentRawData.length === 0) {
      setErrorMsg('No active financial dataset to save in current workspace.');
      return;
    }

    try {
      setErrorMsg(null);
      const targetId = !saveAsNew && activeProject ? activeProject.id : undefined;
      const saved = saveProject(
        newProjectName.trim(),
        currentRawData,
        currentMapping,
        currentIndustry,
        targetId,
        newProjectNotes.trim() || undefined
      );

      setSaveSuccess(true);
      refreshList();
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save project.');
    }
  };

  const handleConfirmDelete = async (id: string) => {
    try {
      setDeletingId(null);
      await deleteProject(id);
      await refreshList();
    } catch (err: any) {
      setErrorMsg(`Failed to delete project: ${err.message}`);
    }
  };

  const handleClearAll = async () => {
    try {
      setConfirmClearAll(false);
      await clearAllProjects();
      await refreshList();
    } catch (err: any) {
      setErrorMsg(`Failed to clear projects: ${err.message}`);
    }
  };

  const handleDuplicate = (id: string) => {
    const dup = duplicateProject(id);
    if (dup) {
      refreshList();
    }
  };

  const handleStartRename = (proj: SavedProject) => {
    setEditingId(proj.id);
    setEditingName(proj.name);
  };

  const handleSaveRename = (id: string) => {
    if (editingName.trim()) {
      renameProject(id, editingName.trim());
      refreshList();
    }
    setEditingId(null);
  };

  const processImportedFile = async (file: File) => {
    setIsImporting(true);
    setErrorMsg(null);

    try {
      const ext = file.name.toLowerCase().split('.').pop() || '';

      // If it's a JSON project file
      if (ext === 'json') {
        const text = await file.text();
        const project = parseProjectFile(text);
        saveProject(
          project.name,
          project.rawData,
          project.mapping,
          project.industry,
          undefined,
          project.notes
        );
        refreshList();
        onLoadProject(project);
        onClose();
        return;
      }

      // If it's a CSV, TSV, or Excel file
      if (['csv', 'tsv', 'tab', 'txt', 'xlsx', 'xls', 'xlsm', 'xlsb'].includes(ext)) {
        const { parseFinancialFile } = await import('../../utils/fileParser');
        const result = await parseFinancialFile(file);
        if (!result || !result.data || result.data.length === 0) {
          throw new Error('No data could be extracted from this file.');
        }

        const mapping = autoMapColumns(result.headers);
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        const cleanName = baseName.replace(/[-_]+/g, ' ');
        const projectName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);

        const project = saveProject(
          projectName,
          result.data,
          mapping,
          'default',
          undefined,
          `Imported directly from ${file.name}`
        );

        refreshList();
        onLoadProject(project);
        onClose();
        return;
      }

      throw new Error(`Unsupported file format (.${ext}). Please select CSV, Excel, or JSON.`);
    } catch (err: any) {
      setErrorMsg(`Import failed: ${err.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processImportedFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      processImportedFile(file);
    }
  };

  const filteredProjects = projects.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.companies.some((c) => c.toLowerCase().includes(q)) ||
      (p.notes && p.notes.toLowerCase().includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
              <FolderOpen size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                Project Library & Workspaces
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
                  {projects.length} Saved
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Persistent storage with client-side IndexedDB & backup export
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Active Workspace Save Panel */}
          <div className="bg-slate-800/60 border border-slate-700/70 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HardDrive size={15} className="text-indigo-400" />
                <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                  Save Active Analysis Workspace
                </h4>
              </div>
              {activeProject && (
                <span className="text-[11px] font-mono text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20">
                  Active: {activeProject.name}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div className="md:col-span-2 space-y-2">
                <input
                  type="text"
                  placeholder="Project Name (e.g., Tech Peers Multiples & Valuation)"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 outline-none focus:border-indigo-500 transition-colors"
                />
                <input
                  type="text"
                  placeholder="Optional notes or assumptions (e.g., FY24 Q4 actuals, 10-K reported)"
                  value={newProjectNotes}
                  onChange={(e) => setNewProjectNotes(e.target.value)}
                  className="w-full bg-slate-950/70 border border-slate-700/80 rounded-lg px-3 py-1.5 text-[11px] text-slate-300 outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <div className="flex flex-col gap-2 justify-center">
                <button
                  disabled={!newProjectName.trim() || !currentRawData || currentRawData.length === 0}
                  onClick={() => handleSave(false)}
                  className="w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                >
                  {saveSuccess ? <Check size={14} className="text-emerald-300" /> : <Save size={14} />}
                  <span>{saveSuccess ? 'Saved to DB!' : activeProject ? 'Update Project' : 'Save Project'}</span>
                </button>

                {activeProject && (
                  <button
                    disabled={!newProjectName.trim() || !currentRawData || currentRawData.length === 0}
                    onClick={() => handleSave(true)}
                    className="w-full py-1.5 px-3 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-slate-200 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 transition-colors"
                  >
                    <Plus size={13} />
                    <span>Save As Copy</span>
                  </button>
                )}
              </div>
            </div>

            {(!currentRawData || currentRawData.length === 0) && (
              <p className="text-[11px] text-amber-400/90 flex items-center gap-1.5 pt-1">
                <AlertCircle size={13} />
                <span>No active dataset loaded in workspace. Upload a CSV/Excel in Data Doctor or load demo data to save.</span>
              </p>
            )}
          </div>

          {/* Import Dropzone & Quick Actions */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-4 text-center transition-all ${
              isDragOver
                ? 'border-indigo-500 bg-indigo-500/10'
                : 'border-slate-700/80 hover:border-slate-600 bg-slate-800/30'
            }`}
          >
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-left">
                <p className="text-xs font-semibold text-slate-200">
                  Import Project File or Financial Dataset
                </p>
                <p className="text-[11px] text-slate-400">
                  Drag and drop <span className="text-indigo-300 font-mono">.fie.json</span> project backups, Excel (<span className="text-emerald-300 font-mono">.xlsx</span>), or CSV
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isImporting}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-400 hover:text-indigo-300 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Upload size={13} />
                  <span>{isImporting ? 'Importing...' : 'Browse File'}</span>
                </button>
                <button
                  type="button"
                  onClick={exportAllProjectsBackup}
                  disabled={projects.length === 0}
                  className="px-3 py-1.5 bg-slate-800/70 hover:bg-slate-700 text-slate-300 border border-slate-700/70 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-40"
                  title="Export all saved projects to a single JSON archive"
                >
                  <Download size={13} />
                  <span>Backup All</span>
                </button>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.fie.json,.csv,.tsv,.tab,.txt,.xlsx,.xls,.xlsm,.xlsb"
              onChange={handleFileInputChange}
              className="hidden"
            />
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-xs flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <div className="flex-1">{errorMsg}</div>
            </div>
          )}

          {/* Projects List Header & Search */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Saved Projects ({filteredProjects.length})
                </span>
                {projects.length > 1 && (
                  confirmClearAll ? (
                    <div className="flex items-center gap-1.5 bg-red-950/70 border border-red-500/50 rounded-lg px-2 py-0.5 text-xs">
                      <span className="text-red-300 font-medium text-[11px]">Delete all {projects.length}?</span>
                      <button
                        onClick={handleClearAll}
                        className="px-2 py-0.5 bg-red-600 hover:bg-red-500 text-white rounded text-[10px] font-bold"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setConfirmClearAll(false)}
                        className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmClearAll(true)}
                      className="text-[11px] text-slate-400 hover:text-red-400 transition-colors underline underline-offset-2"
                    >
                      Delete All
                    </button>
                  )
                )}
              </div>

              {projects.length > 3 && (
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-2 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search projects by name, entity..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-3 py-1 text-xs text-slate-200 outline-none w-56 focus:border-indigo-500"
                  />
                </div>
              )}
            </div>

            {/* List */}
            {projects.length === 0 ? (
              <div className="text-center py-10 text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl space-y-2">
                <FolderOpen size={28} className="mx-auto text-slate-600" />
                <p className="font-medium text-slate-400">No saved projects yet</p>
                <p className="text-[11px] max-w-sm mx-auto">
                  Save your active workspace above or import a financial spreadsheet to build your project library.
                </p>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-xs">
                No projects matching "{searchQuery}"
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className={`border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                      activeProject?.id === proj.id
                        ? 'bg-indigo-950/20 border-indigo-500/50 shadow-sm'
                        : 'bg-slate-800/40 border-slate-700/60 hover:border-slate-600/80 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      {editingId === proj.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveRename(proj.id)}
                            autoFocus
                            className="bg-slate-950 border border-indigo-500 rounded px-2 py-0.5 text-xs text-slate-100 outline-none"
                          />
                          <button
                            onClick={() => handleSaveRename(proj.id)}
                            className="p-1 bg-emerald-600 text-white rounded text-xs"
                          >
                            <Check size={12} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <h5 className="font-bold text-slate-100 text-xs truncate">{proj.name}</h5>
                          {activeProject?.id === proj.id && (
                            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                              Active
                            </span>
                          )}
                          <button
                            onClick={() => handleStartRename(proj)}
                            title="Rename"
                            className="text-slate-500 hover:text-slate-300 transition-colors"
                          >
                            <Edit2 size={11} />
                          </button>
                        </div>
                      )}

                      {proj.notes && (
                        <p className="text-[11px] text-slate-400 truncate italic">
                          "{proj.notes}"
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono">
                        <span className="flex items-center gap-1">
                          <Building size={11} className="text-slate-500" />
                          {proj.companyCount} {proj.companyCount === 1 ? 'entity' : 'entities'} ({proj.companies.slice(0, 3).join(', ')}{proj.companies.length > 3 ? '...' : ''})
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar size={11} className="text-slate-500" />
                          {proj.periodCount} {proj.periodCount === 1 ? 'period' : 'periods'}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock size={11} className="text-slate-500" />
                          {new Date(proj.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {deletingId === proj.id ? (
                        <div className="flex items-center gap-1.5 bg-red-950/80 border border-red-500/60 rounded-lg px-2 py-1 animate-in fade-in duration-150 shadow-sm">
                          <span className="text-[11px] text-red-300 font-semibold whitespace-nowrap">
                            Delete project?
                          </span>
                          <button
                            onClick={() => handleConfirmDelete(proj.id)}
                            className="px-2 py-0.5 bg-red-600 hover:bg-red-500 text-white rounded text-[11px] font-bold transition-colors shadow-sm"
                          >
                            Delete
                          </button>
                          <button
                            onClick={() => setDeletingId(null)}
                            className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-medium transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              onLoadProject(proj);
                              onClose();
                            }}
                            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-all shadow-sm flex items-center gap-1.5"
                          >
                            <FolderOpen size={13} />
                            <span>Open</span>
                          </button>

                          <button
                            onClick={() => exportProjectFile(proj)}
                            title="Download .fie.json project backup"
                            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-700/80 rounded-lg transition-colors border border-slate-700/60"
                          >
                            <Download size={14} />
                          </button>

                          <button
                            onClick={() => handleDuplicate(proj.id)}
                            title="Duplicate project"
                            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-700/80 rounded-lg transition-colors border border-slate-700/60"
                          >
                            <Copy size={14} />
                          </button>

                          <button
                            onClick={() => setDeletingId(proj.id)}
                            title="Delete project"
                            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-700/80 rounded-lg transition-colors border border-slate-700/60"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-950/70 border-t border-slate-800 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            Offline-compatible project storage
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
