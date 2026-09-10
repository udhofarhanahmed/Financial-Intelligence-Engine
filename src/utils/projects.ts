import { SavedProject, RawDataRow, ColumnMapping } from '../types';

const PROJECTS_STORAGE_KEY = 'fie_saved_projects_v4';
const ACTIVE_PROJECT_KEY = 'fie_active_project_id';

export function getSavedProjects(): SavedProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to load saved projects from localStorage', err);
    return [];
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
  const projects = getSavedProjects();
  const now = new Date().toISOString();

  const companiesSet = new Set<string>();
  const periodsSet = new Set<number>();

  const companyCol = mapping.company || 'company';
  const periodCol = mapping.period || 'period';

  rawData.forEach((row) => {
    const comp = row[companyCol];
    if (comp) companiesSet.add(String(comp));
    const per = row[periodCol];
    if (per != null) {
      const pNum = Number(per);
      if (!isNaN(pNum)) periodsSet.add(pNum);
    }
  });

  const companies = Array.from(companiesSet);
  const companyCount = companies.length || 1;
  const periodCount = periodsSet.size || 1;

  const id = existingId || `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const project: SavedProject = {
    id,
    name: name.trim() || `Analysis ${new Date().toLocaleDateString()}`,
    createdAt: existingId ? projects.find((p) => p.id === existingId)?.createdAt || now : now,
    updatedAt: now,
    companyCount,
    companies,
    periodCount,
    industry,
    rawData,
    mapping,
    notes,
  };

  const existingIndex = projects.findIndex((p) => p.id === id);
  if (existingIndex >= 0) {
    projects[existingIndex] = project;
  } else {
    projects.unshift(project);
  }

  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    localStorage.setItem(ACTIVE_PROJECT_KEY, id);
  } catch (err) {
    console.error('Failed to save project to localStorage', err);
  }

  return project;
}

export function deleteProject(id: string): void {
  const projects = getSavedProjects().filter((p) => p.id !== id);
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    if (localStorage.getItem(ACTIVE_PROJECT_KEY) === id) {
      localStorage.removeItem(ACTIVE_PROJECT_KEY);
    }
  } catch (err) {
    console.error('Failed to delete project', err);
  }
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
  a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-analysis.fie.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseProjectFile(jsonContent: string): SavedProject {
  const parsed = JSON.parse(jsonContent);
  if (parsed.project && parsed.project.rawData && parsed.project.mapping) {
    return parsed.project;
  }
  if (parsed.rawData && parsed.mapping) {
    return parsed as SavedProject;
  }
  throw new Error('Invalid project file structure: missing rawData or column mapping.');
}
