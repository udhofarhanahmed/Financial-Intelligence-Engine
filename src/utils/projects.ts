import { SavedProject, RawDataRow, ColumnMapping } from '../types';
import { autoMapColumns } from './mapping';

const PROJECTS_STORAGE_KEY = 'fie_saved_projects_v4';
const ACTIVE_PROJECT_KEY = 'fie_active_project_id';
const DB_NAME = 'fie_financial_db';
const DB_VERSION = 2;
const STORE_PROJECTS = 'projects';

// In-memory project cache for instant synchronous access
let memoryProjectsCache: SavedProject[] | null = null;

// Initialize memory cache from localStorage synchronously
function initCacheFromStorage(): SavedProject[] {
  if (memoryProjectsCache !== null) {
    return memoryProjectsCache;
  }
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (raw) {
      memoryProjectsCache = JSON.parse(raw);
      return memoryProjectsCache || [];
    }
  } catch (err) {
    console.warn('Could not read projects from localStorage, falling back to empty cache', err);
  }
  memoryProjectsCache = [];
  return memoryProjectsCache;
}

// Open IndexedDB safely with fallback
function openDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (event) => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('scenarios')) {
          db.createObjectStore('scenarios', { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        console.warn('IndexedDB failed to open, using localStorage fallback');
        resolve(null);
      };
    } catch (e) {
      console.warn('IndexedDB exception', e);
      resolve(null);
    }
  });
}

const MIGRATION_DONE_KEY = 'fie_indexeddb_migrated_v1';

// Background sync from IndexedDB on startup
export async function syncProjectsFromIndexedDB(): Promise<SavedProject[]> {
  const db = await openDB();
  if (!db) return getSavedProjects();

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.getAll();

      req.onsuccess = () => {
        const list: SavedProject[] = req.result || [];
        const isMigrated = typeof localStorage !== 'undefined' && localStorage.getItem(MIGRATION_DONE_KEY) === 'true';

        if (list.length > 0) {
          // Sort by updatedAt descending
          list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
          memoryProjectsCache = list;
          persistToLocalStorageSafely(list);
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(MIGRATION_DONE_KEY, 'true');
          }
          resolve(list);
        } else if (!isMigrated) {
          // First startup only: migrate legacy localStorage projects to IndexedDB
          const current = getSavedProjects();
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(MIGRATION_DONE_KEY, 'true');
          }
          if (current.length > 0) {
            current.forEach((p) => saveProjectToIndexedDB(p));
          }
          resolve(current);
        } else {
          // Database was deliberately cleared or all projects deleted
          memoryProjectsCache = [];
          persistToLocalStorageSafely([]);
          resolve([]);
        }
      };

      req.onerror = () => resolve(getSavedProjects());
    } catch (err) {
      console.warn('Failed to query IndexedDB', err);
      resolve(getSavedProjects());
    }
  });
}

// Kick off async sync immediately on module load
if (typeof window !== 'undefined') {
  syncProjectsFromIndexedDB().catch(console.error);
}

// Save a project to IndexedDB in background
async function saveProjectToIndexedDB(project: SavedProject): Promise<void> {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.put(project);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch (e) {
      console.warn('Failed to persist project to IndexedDB', e);
      resolve();
    }
  });
}

// Delete a project from IndexedDB in background
async function deleteProjectFromIndexedDB(id: string): Promise<void> {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch (e) {
      console.warn('Failed to delete project from IndexedDB', e);
      resolve();
    }
  });
}

// Safely persist to localStorage with quota protection
function persistToLocalStorageSafely(projects: SavedProject[]): void {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
  } catch (quotaError) {
    console.warn('LocalStorage quota reached. Pruning raw data for localStorage cache (IndexedDB preserves full models).');
    try {
      // Store lightweight representations in localStorage (first 50 rows per project)
      const pruned = projects.map((p) => ({
        ...p,
        rawData: p.rawData ? p.rawData.slice(0, 50) : [],
      }));
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(pruned));
    } catch (e2) {
      console.warn('Could not write even pruned projects to localStorage; relying entirely on IndexedDB and memory cache.');
    }
  }
}

function notifyProjectsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fie_projects_updated'));
  }
}

export function getSavedProjects(): SavedProject[] {
  return initCacheFromStorage();
}

export function getActiveProjectId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROJECT_KEY);
  } catch {
    return null;
  }
}

export function setActiveProjectId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_PROJECT_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_PROJECT_KEY);
    }
  } catch (err) {
    console.warn('Could not set active project ID', err);
  }
}

export function saveProject(
  name: string,
  rawData: RawDataRow[],
  mapping: ColumnMapping,
  industry: string,
  existingId?: string,
  notes?: string
): SavedProject {
  if (!rawData || !Array.isArray(rawData) || rawData.length === 0) {
    throw new Error('Cannot save project: No financial data rows available to store.');
  }

  const projects = getSavedProjects();
  const now = new Date().toISOString();

  const companiesSet = new Set<string>();
  const periodsSet = new Set<number>();

  const companyCol = mapping.company || 'company';
  const periodCol = mapping.period || 'period';

  rawData.forEach((row) => {
    const comp = row[companyCol];
    if (comp) companiesSet.add(String(comp).trim());
    const per = row[periodCol];
    if (per != null) {
      const pNum = Number(per);
      if (!isNaN(pNum)) periodsSet.add(pNum);
    }
  });

  const companies = Array.from(companiesSet);
  const companyCount = companies.length || 1;
  const periodCount = periodsSet.size || 1;

  const id = existingId || `proj_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

  const existingProject = existingId ? projects.find((p) => p.id === existingId) : null;

  const project: SavedProject = {
    id,
    name: name.trim() || (companies[0] ? `${companies[0]} Financial Analysis` : `Analysis Project ${new Date().toLocaleDateString()}`),
    createdAt: existingProject ? existingProject.createdAt : now,
    updatedAt: now,
    companyCount,
    companies,
    periodCount,
    industry: industry || 'default',
    rawData,
    mapping: mapping || {},
    notes,
  };

  const existingIndex = projects.findIndex((p) => p.id === id);
  if (existingIndex >= 0) {
    projects[existingIndex] = project;
  } else {
    projects.unshift(project);
  }

  memoryProjectsCache = projects;
  persistToLocalStorageSafely(projects);
  setActiveProjectId(id);

  // Durable write to IndexedDB
  saveProjectToIndexedDB(project).catch(console.error);

  notifyProjectsUpdated();
  return project;
}

export async function deleteProject(id: string): Promise<void> {
  const projects = getSavedProjects().filter((p) => p.id !== id);
  memoryProjectsCache = projects;
  persistToLocalStorageSafely(projects);

  if (getActiveProjectId() === id) {
    setActiveProjectId(null);
  }

  await deleteProjectFromIndexedDB(id);
  notifyProjectsUpdated();
}

export async function clearAllProjects(): Promise<void> {
  memoryProjectsCache = [];
  persistToLocalStorageSafely([]);
  setActiveProjectId(null);

  const db = await openDB();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_PROJECTS, 'readwrite');
        const store = tx.objectStore(STORE_PROJECTS);
        const req = store.clear();
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  notifyProjectsUpdated();
}

export function duplicateProject(id: string): SavedProject | null {
  const proj = getProject(id);
  if (!proj) return null;

  return saveProject(
    `${proj.name} (Copy)`,
    proj.rawData,
    proj.mapping,
    proj.industry,
    undefined,
    proj.notes
  );
}

export function renameProject(id: string, newName: string): SavedProject | null {
  const proj = getProject(id);
  if (!proj || !newName.trim()) return null;

  return saveProject(
    newName.trim(),
    proj.rawData,
    proj.mapping,
    proj.industry,
    proj.id,
    proj.notes
  );
}

export function getProject(id: string): SavedProject | null {
  const projects = getSavedProjects();
  return projects.find((p) => p.id === id) ?? null;
}

export function exportProjectFile(project: SavedProject): void {
  const exportPayload = {
    app: 'Financial Intelligence Engine',
    version: '4.0.0',
    exportedAt: new Date().toISOString(),
    project,
  };

  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const safeName = (project.name || 'analysis').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.download = `${safeName}.fie.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAllProjectsBackup(): void {
  const projects = getSavedProjects();
  const exportPayload = {
    app: 'Financial Intelligence Engine',
    version: '4.0.0',
    type: 'ALL_PROJECTS_BACKUP',
    exportedAt: new Date().toISOString(),
    count: projects.length,
    projects,
  };

  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fie-all-projects-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseProjectFile(jsonContent: string): SavedProject {
  const parsed = JSON.parse(jsonContent);

  // Single project wrapper
  if (parsed.project && Array.isArray(parsed.project.rawData) && parsed.project.mapping) {
    return parsed.project as SavedProject;
  }

  // Direct project object
  if (Array.isArray(parsed.rawData) && parsed.mapping) {
    return parsed as SavedProject;
  }

  // Raw dataset array (auto-convert to project)
  if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
    const headers = Object.keys(parsed[0]);
    const mapping = autoMapColumns(headers);
    return {
      id: `proj_imported_${Date.now()}`,
      name: `Imported Dataset (${new Date().toLocaleDateString()})`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      companyCount: new Set(parsed.map((r: any) => r.company || r.Company || '')).size || 1,
      companies: Array.from(new Set(parsed.map((r: any) => String(r.company || r.Company || '')))).filter(Boolean),
      periodCount: new Set(parsed.map((r: any) => r.period || r.Period || r.year || r.Year || '')).size || 1,
      industry: 'default',
      rawData: parsed as RawDataRow[],
      mapping,
    };
  }

  throw new Error(
    'Invalid project file structure: The file does not contain valid project metadata or a supported financial dataset.'
  );
}
