import React, { useState, useEffect } from 'react';
import { X, FolderOpen, Save, Trash2, Download, Upload, Plus, Check } from 'lucide-react';
import { SavedProject, RawDataRow, ColumnMapping } from '../../types';
import {
  getSavedProjects,
  saveProject,
  deleteProject,
  exportProjectFile,
  parseProjectFile,
} from '../../utils/projects';

interface ProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRawData: RawDataRow[];
  currentMapping: ColumnMapping;
  currentIndustry: string;
  onLoadProject: (project: SavedProject) => void;
}

export function ProjectsModal({
  isOpen,
  onClose,
  currentRawData,
  currentMapping,
  currentIndustry,
  onLoadProject,
}: ProjectsModalProps) {
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [newProjectName, setNewProjectName] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refreshList = () => {
    setProjects(getSavedProjects());
  };

  useEffect(() => {
    if (isOpen) {
      refreshList();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveCurrent = () => {
    if (!newProjectName.trim()) return;
    try {
      saveProject(
        newProjectName,
        currentRawData,
        currentMapping,
        currentIndustry
      );
      setNewProjectName('');
      setSaveSuccess(true);
      refreshList();
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save project');
    }
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this saved analysis project?')) {
      deleteProject(id);
      refreshList();
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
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
      } catch (err: any) {
        setErrorMsg('Invalid project file: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
              <FolderOpen size={18} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100">Saved Projects & Analyses</h3>
              <p className="text-xs text-slate-400">Save, restore, or export complete financial workspaces</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Save Active Workspace */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Save Current Workspace
            </h4>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Project Name (e.g. FY24 Tech Peer Valuation)"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 outline-none focus:border-indigo-500"
              />
              <button
                disabled={!newProjectName.trim() || currentRawData.length === 0}
                onClick={handleSaveCurrent}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                {saveSuccess ? <Check size={14} className="text-emerald-300" /> : <Save size={14} />}
                <span>{saveSuccess ? 'Saved' : 'Save'}</span>
              </button>
            </div>
            {currentRawData.length === 0 && (
              <p className="text-[11px] text-amber-400">No active dataset loaded to save.</p>
            )}
          </div>

          {/* Import / Export Controls */}
          <div className="flex items-center justify-between text-xs pt-1">
            <span className="font-semibold text-slate-400 uppercase tracking-wider text-[11px]">
              Saved Projects ({projects.length})
            </span>
            <label className="cursor-pointer inline-flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 transition-colors">
              <Upload size={13} />
              <span>Import Project File</span>
              <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
            </label>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-xs">
              {errorMsg}
            </div>
          )}

          {/* Projects List */}
          {projects.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
              No saved projects yet. Save your current analysis above to access it across sessions.
            </div>
          ) : (
            <div className="space-y-2">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="bg-slate-800/40 border border-slate-700/50 hover:border-slate-600/70 rounded-xl p-3.5 flex items-center justify-between transition-colors"
                >
                  <div className="space-y-1">
                    <h5 className="font-semibold text-slate-200 text-xs">{proj.name}</h5>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                      <span>{proj.companyCount} {proj.companyCount === 1 ? 'entity' : 'entities'}</span>
                      <span>•</span>
                      <span>{proj.periodCount} {proj.periodCount === 1 ? 'period' : 'periods'}</span>
                      <span>•</span>
                      <span>{new Date(proj.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        onLoadProject(proj);
                        onClose();
                      }}
                      className="px-2.5 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-100 rounded-lg text-xs font-medium transition-colors"
                    >
                      Open
                    </button>
                    <button
                      onClick={() => exportProjectFile(proj)}
                      title="Download project JSON"
                      className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
                    >
                      <Download size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(proj.id)}
                      title="Delete project"
                      className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-950/60 border-t border-slate-800 flex justify-end">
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
