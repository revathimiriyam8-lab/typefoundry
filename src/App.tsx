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
    },
    [activeProject, mutateActiveProject]
  );

  const handleSelectStyle = useCallback(
    (styleId: string) => {
      if (!activeProject) return;
      setActiveProject({ ...activeProject, activeStyleId: styleId });
    },
    [activeProject]
  );

  const handleCreateProject = async (payload: {
    name: string;
    designer: string;
    foundry: string;
    classification: FontProject['classification'];
    unitsPerEm: number;
    seedTemplate: 'minimal' | 'sans' | 'serif';
  }) => {
    const created = await createProject({ mode: 'new', ...payload });
    await refreshProjectList();
    setActiveProject(created);
    setHasUnsavedChanges(false);
    setSelectedUnicode(65);
    setActiveModule('glyph-editor');
    setViewMode('studio');
  };

  if (viewMode === 'landing') {
    return (
      <>
        <LandingPage
          projects={projects}
          activeProject={activeProject}
          liveFontFamily={liveFontFamily}
          storageRoot={storageRoot}
          theme={theme}
          currentUser={currentUser}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          onRequireLogin={openLoginPrompt}
          onLogout={handleLogout}
          onEnterStudio={(mod) => {
            if (mod) setActiveModule(mod);
            setViewMode('studio');
          }}
          onOpenProject={async (id, targetMod) => {
            try {
              await openProjectById(id, targetMod);
              if (targetMod) setViewMode('studio');
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Failed to open typeface project.');
            }
          }}
          onCreateProject={handleCreateProject}
        />
        <AuthModal
          open={authModalOpen}
          reason={authModalReason}
          onClose={() => {
            setAuthModalOpen(false);
            pendingAuthActionRef.current = null;
          }}
          onAuthenticated={handleAuthenticated}
        />
      </>
    );
  }

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden bg-[#FAF7F2] dark:bg-[#19161D] text-[#29252D] dark:text-[#F4EFE8]">
      <TopBar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        onReturnToLanding={() => setViewMode('landing')}
        hasUnsavedChanges={hasUnsavedChanges}
        saving={saving}
        onSaveProject={handleSaveProject}
      />

      {/* Error & Browser Draft Recovery Banners */}
      {error && (
        <div className="no-print shrink-0 px-6 py-2 bg-red-50 dark:bg-red-950/40 border-b border-red-200 dark:border-red-900 flex items-center justify-between text-xs text-red-700 dark:text-red-300">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {recoverableDraft && (
        <div className="no-print shrink-0 px-6 py-2 bg-[#EAE4F5] dark:bg-[#362C42] border-b border-[#47334F]/20 flex items-center justify-between text-xs text-[#47334F] dark:text-[#F4EFE8]">
          <span>
            Recovered unsaved browser draft for <strong>{recoverableDraft.name}</strong> from{' '}
            {new Date(recoverableDraft.updatedAt).toLocaleTimeString()}.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveProject(recoverableDraft);
                setHasUnsavedChanges(true);
                setRecoverableDraft(null);
              }}
              className="px-3 py-1 rounded bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D] font-medium"
            >
              Restore Draft
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem(`${DRAFT_PREFIX}${recoverableDraft.id}`);
                } catch {
                  // ignore
                }
                setRecoverableDraft(null);
              }}
              className="px-2.5 py-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Main Studio Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          onReturnToLanding={() => setViewMode('landing')}
          currentUser={currentUser}
          onLogout={handleLogout}
          projects={projects}
          activeProject={activeProject}
          onSwitchProject={(id) => openProjectById(id)}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          width={sidebarWidth}
        />

        {/* Resizable Sidebar Handle */}
        {!sidebarCollapsed && (
          <div
            onPointerDown={() => {
              resizingSidebarRef.current = true;
            }}
            title="Drag to resize sidebar"
            className="no-print w-1 cursor-col-resize bg-transparent hover:bg-[#D9A9B5]/60 transition-colors shrink-0"
          />
        )}

        {/* Active Module Viewport */}
        <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
          {loading || !activeProject || !activeStyle ? (
            <div className="h-full flex items-center justify-center text-sm text-[#655E6B] dark:text-[#ABA2B3]">
              Loading TypeFoundry Studio…
            </div>
          ) : (
            <>
              {activeModule === 'dashboard' && (
                <Dashboard
                  projects={projects}
                  activeProject={activeProject}
                  storageRoot={storageRoot}
                  onOpenNewModal={() => setNewModalOpen(true)}
                  onOpenProject={(id, mod) => openProjectById(id, mod)}
                  onNavigate={setActiveModule}
                />
              )}
              {activeModule === 'projects' && (
                <ProjectManager
                  projects={projects}
                  activeProject={activeProject}
                  onOpenNewModal={() => setNewModalOpen(true)}
                  onSwitchProject={(id) => openProjectById(id)}
                  onUpdateProject={mutateActiveProject}
                  onSaveProject={handleSaveProject}
                  onDuplicateProject={async (srcId, name) => {
                    const dup = await createProject({
                      mode: 'duplicate',
                      sourceProjectId: srcId,
                      name,
                    });
                    await refreshProjectList();
                    setActiveProject(dup);
                    setHasUnsavedChanges(false);
                  }}
                  onDeleteProject={async (id) => {
                    await deleteProject(id);
                    const nextList = await refreshProjectList();
                    if (activeProject.id === id && nextList[0]) {
                      await openProjectById(nextList[0].id);
                    }
                  }}
                  onImportProjectJson={async (proj) => {
                    const imported = await createProject({ mode: 'import-json', project: proj });
                    await refreshProjectList();
                    setActiveProject(imported);
                    setHasUnsavedChanges(false);
                  }}
                  onProjectRestored={(restored) => {
                    setActiveProject(restored);
                    setHasUnsavedChanges(false);
                    refreshProjectList();
                  }}
                />
              )}
              {activeModule === 'glyph-editor' && (
                <GlyphEditor
                  project={activeProject}
                  style={activeStyle}
                  selectedUnicode={selectedUnicode}
                  onSelectUnicode={setSelectedUnicode}
                  onSelectStyle={handleSelectStyle}
                  onUpdateGlyph={handleUpdateGlyph}
                  onJumpToCharMap={() => setActiveModule('character-map')}
                />
              )}
              {activeModule === 'character-map' && (
                <CharacterMap
                  project={activeProject}
                  style={activeStyle}
                  selectedUnicode={selectedUnicode}
                  onSelectAndEditGlyph={(u) => {
                    setSelectedUnicode(u);
                    setActiveModule('glyph-editor');
                  }}
                  onCreateGlyph={handleUpdateGlyph}
                />
              )}
              {activeModule === 'family-manager' && (
                <FamilyManager
                  project={activeProject}
                  onUpdateProject={mutateActiveProject}
                  onEditStyle={(styleId) => {
                    handleSelectStyle(styleId);
                    setActiveModule('glyph-editor');
                  }}
                />
              )}
              {activeModule === 'spacing-kerning' && (
                <SpacingKerning
                  project={activeProject}
                  style={activeStyle}
                  onUpdateGlyph={handleUpdateGlyph}
                  onUpdateKerning={handleUpdateKerning}
                />
              )}
              {activeModule === 'typography-preview' && (
                <TypographyPreview
                  project={activeProject}
                  style={activeStyle}
                  liveFontFamily={liveFontFamily}
                  onSelectStyle={handleSelectStyle}
                />
              )}
              {activeModule === 'metrics-editor' && (
                <MetricsEditor
                  project={activeProject}
                  style={activeStyle}
                  onUpdateMetrics={handleUpdateMetrics}
                />
              )}
              {activeModule === 'variable-studio' && (
                <VariableStudio
                  project={activeProject}
                  style={activeStyle}
                  onUpdateProject={mutateActiveProject}
                />
              )}
              {activeModule === 'pairing-lab' && (
                <PairingLab
                  projects={projects}
                  activeProject={activeProject}
                  onUpdateProject={mutateActiveProject}
                />
              )}
              {activeModule === 'specimen-generator' && (
                <SpecimenGenerator
                  project={activeProject}
                  style={activeStyle}
                  liveFontFamily={liveFontFamily}
                />
              )}
              {activeModule === 'import-export' && (
                <ImportExportStudio
                  project={activeProject}
                  style={activeStyle}
                  onSelectStyle={handleSelectStyle}
                  onProjectImported={async (imported) => {
                    await refreshProjectList();
                    setActiveProject(imported);
                    setHasUnsavedChanges(false);
                    setSelectedUnicode(65);
                  }}
                />
              )}
              {activeModule === 'validation' && (
                <FontValidation
                  project={activeProject}
                  style={activeStyle}
                  onJumpToGlyph={(u) => {
                    setSelectedUnicode(u);
                    setActiveModule('glyph-editor');
                  }}
                />
              )}
              {activeModule === 'documentation' && <Documentation />}
            </>
          )}
        </main>
      </div>

      <NewProjectModal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        onCreate={handleCreateProject}
      />

      <AuthModal
        open={authModalOpen}
        reason={authModalReason}
        onClose={() => {
          setAuthModalOpen(false);
          pendingAuthActionRef.current = null;
        }}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
