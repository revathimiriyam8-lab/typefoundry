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
