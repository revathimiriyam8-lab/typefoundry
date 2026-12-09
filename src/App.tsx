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
  }, []);

  // Initial studio boot: fetch local projects from TypeFoundryProjects/ with retry + graceful fallback
  useEffect(() => {
    let cancelled = false;
    const bootFromApi = async () => {
      const list = await refreshProjectList();
      if (cancelled) return;
      const preferredId = (() => {
        try {
          return localStorage.getItem(LAST_PROJECT_KEY);
        } catch {
          return null;
        }
      })();
      const first = list.find((p) => p.id === preferredId) || list[0];
      if (first) {
        await openProjectById(first.id);
      }
    };

    (async () => {
      setLoading(true);
      try {
        try {
          await bootFromApi();
        } catch {
          // Retry once briefly in case the local server was still restarting
          await new Promise((r) => window.setTimeout(r, 600));
          if (cancelled) return;
          await bootFromApi();
        }
      } catch (err) {
        if (!cancelled) {
          const starters = createStarterProjects();
          const summaries: ProjectSummary[] = starters.map((proj) => {
            const st = proj.styles[0];
            const previewChars = ['A', 'g', 'R', 'a', 'e', 'o', 'S', '2', '&'];
            const sampleGlyphs: ProjectSummary['sampleGlyphs'] = {};
            for (const ch of previewChars) {
              const g = st?.glyphs[String(ch.codePointAt(0))];
              if (g) sampleGlyphs[ch] = { contours: g.contours, advanceWidth: g.advanceWidth };
            }
            return {
              id: proj.id,
              name: proj.name,
              slug: proj.slug,
              designer: proj.designer,
              foundry: proj.foundry,
              version: proj.version,
              classification: proj.classification,
              updatedAt: proj.updatedAt,
              styleCount: proj.styles.length,
              glyphCount: st
                ? Object.values(st.glyphs).filter((g) => g.unicode === 32 || g.contours.length > 0).length
                : 0,
              kerningCount: st ? st.kerning.length : 0,
              previewChars,
              sampleGlyphs,
              metrics: proj.metrics,
            };
          });
          setProjects(summaries);
          setActiveProject(starters[0] || null);
          setError(err instanceof Error ? err.message : 'Unable to connect to local studio server.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshProjectList, openProjectById]);

  const activeStyle =
    activeProject?.styles?.find((s) => s.id === activeProject.activeStyleId) ||
    activeProject?.styles?.[0] ||
    null;

  // Live compile active style to browser FontFace whenever project or style changes (debounced 220ms)
  useEffect(() => {
    if (!activeProject || !activeStyle) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const fam = await loadLiveStyleFontFace(activeProject, activeStyle);
      if (!cancelled) setLiveFontFamily(fam);
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeProject, activeStyle]);

  // Persist unsaved edits into browser localStorage for crash recovery
  const mutateActiveProject = useCallback((next: FontProject) => {
    const stamped = { ...next, updatedAt: new Date().toISOString() };
    setActiveProject(stamped);
    setHasUnsavedChanges(true);
    try {
      localStorage.setItem(`${DRAFT_PREFIX}${stamped.id}`, JSON.stringify(stamped));
    } catch {
      // Ignore storage quota limits for very large fonts
    }
  }, []);

  const handleSaveProject = useCallback(async () => {
    if (!activeProject || saving) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await saveProject(activeProject);
      setActiveProject(saved);
      setHasUnsavedChanges(false);
      setRecoverableDraft(null);
      try {
        localStorage.removeItem(`${DRAFT_PREFIX}${saved.id}`);
      } catch {
        // ignore
      }
      await refreshProjectList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  }, [activeProject, saving, refreshProjectList]);

  // Global Cmd/Ctrl+S save shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveProject();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSaveProject]);

  const handleUpdateGlyph = useCallback(
    (glyph: GlyphData) => {
      if (!activeProject || !activeStyle) return;
      const nextStyles = activeProject.styles.map((s) =>
        s.id === activeStyle.id
          ? { ...s, glyphs: { ...s.glyphs, [String(glyph.unicode)]: glyph } }
          : s
      );
      mutateActiveProject({ ...activeProject, styles: nextStyles });
    },
    [activeProject, activeStyle, mutateActiveProject]
  );

  const handleUpdateKerning = useCallback(
    (kerning: KerningPair[]) => {
      if (!activeProject || !activeStyle) return;
      const nextStyles = activeProject.styles.map((s) =>
        s.id === activeStyle.id ? { ...s, kerning } : s
      );
      mutateActiveProject({ ...activeProject, styles: nextStyles });
    },
    [activeProject, activeStyle, mutateActiveProject]
  );

  const handleUpdateMetrics = useCallback(
    (metrics: FontMetrics) => {
      if (!activeProject) return;
      mutateActiveProject({ ...activeProject, metrics });
