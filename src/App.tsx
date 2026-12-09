import React, { useState, useEffect, useCallback, useRef } from 'react';
import type {
  FontMetrics,
  FontProject,
  GlyphData,
  KerningPair,
  ProjectSummary,
  StudioModule,
} from './types/font.ts';
import {
  createProject,
  deleteProject,
  isValidFontProject,
  listProjects,
  loadProject,
  logoutStudioUser,
  saveProject,
  type StudioUser,
} from './services/api.ts';
import { createStarterProjects } from './engine/starterProjects.ts';
import { loadLiveStyleFontFace } from './services/liveFontLoader.ts';
import { TopBar } from './components/TopBar.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { NewProjectModal } from './components/NewProjectModal.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { Dashboard } from './modules/Dashboard.tsx';
import { ProjectManager } from './modules/ProjectManager.tsx';
import { GlyphEditor } from './modules/GlyphEditor.tsx';
import { CharacterMap } from './modules/CharacterMap.tsx';
import { FamilyManager } from './modules/FamilyManager.tsx';
import { SpacingKerning } from './modules/SpacingKerning.tsx';
import { TypographyPreview } from './modules/TypographyPreview.tsx';
import { MetricsEditor } from './modules/MetricsEditor.tsx';
import { VariableStudio } from './modules/VariableStudio.tsx';
import { PairingLab } from './modules/PairingLab.tsx';
import { SpecimenGenerator } from './modules/SpecimenGenerator.tsx';
import { ImportExportStudio } from './modules/ImportExportStudio.tsx';
import { FontValidation } from './modules/FontValidation.tsx';
import { Documentation } from './modules/Documentation.tsx';
import { LandingPage } from './modules/LandingPage.tsx';

const THEME_KEY = 'typefoundry_theme';
const LAST_PROJECT_KEY = 'typefoundry_last_project_id';
const DRAFT_PREFIX = 'typefoundry_draft_';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [viewMode, setViewMode] = useState<'landing' | 'studio'>('landing');
  const [activeModule, setActiveModule] = useState<StudioModule>('dashboard');
  const [storageRoot, setStorageRoot] = useState('TypeFoundryProjects/');
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [activeProject, setActiveProject] = useState<FontProject | null>(null);
  const [selectedUnicode, setSelectedUnicode] = useState<number>(65); // 'A'
  const [liveFontFamily, setLiveFontFamily] = useState<string>('Fraunces');

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recoverableDraft, setRecoverableDraft] = useState<FontProject | null>(null);

  const [currentUser, setCurrentUser] = useState<StudioUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const pendingAuthActionRef = useRef<(() => void | Promise<void>) | null>(null);

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(236);
  const resizingSidebarRef = useRef(false);

  const openLoginPrompt = useCallback(
    (reason: string, afterLogin?: () => void | Promise<void>) => {
      pendingAuthActionRef.current = afterLogin || null;
      setAuthModalReason(reason);
      setAuthModalOpen(true);
    },
    []
  );

  const handleAuthenticated = useCallback((user: StudioUser) => {
    setCurrentUser(user);
    setAuthModalOpen(false);
    setAuthModalReason(null);
    const pending = pendingAuthActionRef.current;
    pendingAuthActionRef.current = null;
    if (pending) {
      void Promise.resolve(pending()).catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to complete action.');
      });
    }
  }, []);

  const handleLogout = useCallback(async () => {
    await logoutStudioUser();
    setCurrentUser(null);
    pendingAuthActionRef.current = null;
    setViewMode('landing');
  }, []);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage quota issues
    }
  }, [theme]);

  // Resizable sidebar pointer listeners
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!resizingSidebarRef.current) return;
      setSidebarWidth(Math.max(196, Math.min(320, e.clientX)));
    };
    const onUp = () => {
      resizingSidebarRef.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const refreshProjectList = useCallback(async () => {
    const res = await listProjects();
    setStorageRoot(res.storageRoot);
    const list = Array.isArray(res.projects) ? res.projects : [];
    setProjects(list);
    return list;
  }, []);

  const openProjectById = useCallback(async (id: string, targetMod?: StudioModule) => {
    setError(null);
    const loaded = await loadProject(id);
    if (!isValidFontProject(loaded)) {
      throw new Error(`Loaded project "${id}" is missing valid style data.`);
    }
    setActiveProject(loaded);
    setHasUnsavedChanges(false);
    setRecoverableDraft(null);
    if (targetMod) setActiveModule(targetMod);
    try {
      localStorage.setItem(LAST_PROJECT_KEY, loaded.id);
      const rawDraft = localStorage.getItem(`${DRAFT_PREFIX}${loaded.id}`);
      if (rawDraft) {
        const draft = JSON.parse(rawDraft) as unknown;
        if (isValidFontProject(draft) && draft.updatedAt && draft.updatedAt > loaded.updatedAt) {
          setRecoverableDraft(draft);
        } else {
          localStorage.removeItem(`${DRAFT_PREFIX}${loaded.id}`);
        }
      }
    } catch {
      // Ignore malformed local draft
    }
