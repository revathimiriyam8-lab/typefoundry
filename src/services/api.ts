import type {
  BackupEntry,
  FontProject,
  ProjectSummary,
  ValidationReport,
} from '../types/font.ts';

export function isValidFontProject(value: unknown): value is FontProject {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<FontProject>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.name === 'string' &&
    Array.isArray(candidate.styles) &&
    candidate.styles.length > 0 &&
    Boolean(candidate.metrics) &&
    typeof candidate.metrics?.unitsPerEm === 'number'
  );
}

async function handleJson<T>(res: Response): Promise<T> {
  const rawText = await res.text();
  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      if (!res.ok) {
        throw new Error(`Request failed (${res.status})`);
      }
      throw new Error('Studio server returned an unexpected non-JSON response.');
    }
  }
  if (!res.ok) {
    const errMsg =
      parsed && typeof parsed === 'object' && 'error' in parsed
        ? String((parsed as { error?: unknown }).error || '')
        : '';
    throw new Error(errMsg || `Request failed (${res.status})`);
  }
  if (parsed === null || typeof parsed !== 'object') {
    throw new Error('Studio server returned an empty response.');
  }
  return parsed as T;
}

function assertFontProject(data: unknown, context: string): FontProject {
  if (!isValidFontProject(data)) {
    throw new Error(`Received invalid font project data while ${context}.`);
  }
  return data;
}

export interface StudioUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

/** Held strictly in JS memory (never written to localStorage or sessionStorage). */
let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) };
  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return headers;
}

export async function getAuthStatus(): Promise<{ hasUsers: boolean }> {
  const res = await fetch('/api/auth/status');
  const data = await handleJson<{ hasUsers?: unknown }>(res);
  return { hasUsers: Boolean(data.hasUsers) };
}

export async function registerStudioUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ token: string; user: StudioUser }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await handleJson<{ token?: unknown; user?: unknown }>(res);
  if (typeof data.token !== 'string' || !data.user || typeof data.user !== 'object') {
    throw new Error('Invalid authentication response from server.');
  }
  setAuthToken(data.token);
  return { token: data.token, user: data.user as StudioUser };
}

export async function loginStudioUser(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: StudioUser }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await handleJson<{ token?: unknown; user?: unknown }>(res);
  if (typeof data.token !== 'string' || !data.user || typeof data.user !== 'object') {
    throw new Error('Invalid authentication response from server.');
  }
  setAuthToken(data.token);
  return { token: data.token, user: data.user as StudioUser };
}

export async function logoutStudioUser(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: authHeaders(),
    });
  } finally {
    setAuthToken(null);
  }
}

export async function listProjects(): Promise<{ storageRoot: string; projects: ProjectSummary[] }> {
  const res = await fetch('/api/projects', { headers: authHeaders() });
  const data = await handleJson<{ storageRoot?: unknown; projects?: unknown }>(res);
  if (!Array.isArray(data.projects)) {
    throw new Error('Received invalid project list from studio server.');
  }
  return {
    storageRoot: typeof data.storageRoot === 'string' ? data.storageRoot : 'TypeFoundryProjects/',
    projects: data.projects as ProjectSummary[],
  };
}

export async function loadProject(id: string): Promise<FontProject> {
  const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, { headers: authHeaders() });
  const data = await handleJson<unknown>(res);
  return assertFontProject(data, `loading project "${id}"`);
}

export async function createProject(payload: {
  mode?: 'new' | 'duplicate' | 'import-json';
  sourceProjectId?: string;
  name?: string;
  designer?: string;
  foundry?: string;
  classification?: FontProject['classification'];
  unitsPerEm?: number;
  seedTemplate?: 'minimal' | 'sans' | 'serif';
  project?: FontProject;
}): Promise<FontProject> {
  const res = await fetch('/api/projects', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await handleJson<unknown>(res);
  return assertFontProject(data, 'creating project');
}

export async function saveProject(project: FontProject): Promise<FontProject> {
  const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(project),
  });
  const data = await handleJson<unknown>(res);
  return assertFontProject(data, `saving project "${project.name}"`);
}

export async function deleteProject(id: string): Promise<{ deleted: boolean; id: string }> {
  const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return handleJson(res);
}

export async function listBackups(projectId: string): Promise<{ backups: BackupEntry[] }> {
  const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}/backups`, {
    headers: authHeaders(),
  });
  const data = await handleJson<{ backups?: unknown }>(res);
  return { backups: Array.isArray(data.backups) ? (data.backups as BackupEntry[]) : [] };
}

export async function restoreBackup(projectId: string, filename: string): Promise<FontProject> {
  const res = await fetch(
    `/api/projects/${encodeURIComponent(projectId)}/backups/${encodeURIComponent(filename)}/restore`,
    { method: 'POST', headers: authHeaders() }
  );
  const data = await handleJson<unknown>(res);
  return assertFontProject(data, `restoring backup "${filename}"`);
}

export interface ExportResponse {
  filename: string;
  mimeType: string;
  savedPath: string;
  byteLength: number;
  base64: string;
  validation?: ValidationReport;
}

export async function exportFontFile(
  project: FontProject,
  styleId: string,
  format: 'otf' | 'ttf' | 'woff' | 'svg' | 'ufo-json'
): Promise<ExportResponse> {
  const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/export`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ format, styleId, project }),
  });
  return handleJson(res);
}

export async function importFontBinary(filename: string, base64: string): Promise<FontProject> {
  const res = await fetch('/api/import/font', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ filename, base64 }),
  });
  const data = await handleJson<unknown>(res);
  return assertFontProject(data, `importing "${filename}"`);
}

export async function validateProjectServer(
  project: FontProject,
  styleId?: string
): Promise<ValidationReport> {
  const res = await fetch('/api/validate', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ project, styleId }),
  });
  return handleJson(res);
}

/** Trigger a browser file download from a base64 payload. */
export function downloadBase64File(base64: string, filename: string, mimeType: string): void {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
