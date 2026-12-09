import React, { useState } from 'react';
import {
  ArrowRight,
  PenTool,
  ArrowDownUp,
  MoveHorizontal,
  FolderKanban,
  Sun,
  Moon,
  CheckCircle2,
  AlertCircle,
  LogIn,
  LogOut,
} from 'lucide-react';
import type { FontProject, ProjectSummary, StudioModule } from '../types/font.ts';
import type { StudioUser } from '../services/api.ts';
import { GlyphSvg } from '../components/GlyphSvg.tsx';

interface LandingPageProps {
  projects: ProjectSummary[];
  activeProject: FontProject | null;
  liveFontFamily: string;
  storageRoot: string;
  theme: 'light' | 'dark';
  currentUser: StudioUser | null;
  onToggleTheme: () => void;
  onRequireLogin: (reason: string, afterLogin?: () => void | Promise<void>) => void;
  onLogout: () => void;
  onEnterStudio: (targetModule?: StudioModule) => void;
  onOpenProject: (id: string, targetModule?: StudioModule) => void;
  onCreateProject: (payload: {
    name: string;
    designer: string;
    foundry: string;
    classification: FontProject['classification'];
    unitsPerEm: number;
    seedTemplate: 'minimal' | 'sans' | 'serif';
  }) => Promise<void>;
}

const HERO_IMG = '/src/assets/images/hero_foundry_studio_1796623269636.jpg';
const METAL_IMG = '/src/assets/images/foundry_metal_type_1796623269873.jpg';
const SPECIMEN_IMG = '/src/assets/images/foundry_specimen_books_1796623270722.jpg';

const SPECIMEN_GLYPHS = ['A', 'g', 'R', 'S', 'e', 'o', 'B', 'k', 'M', '2', '9', '&'];

const CAPABILITIES: Array<{
  num: string;
  title: string;
  description: string;
  outcome: string;
  module: StudioModule;
  actionLabel: string;
  span: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    num: '01.',
    title: 'Cubic Bézier Vector Glyph Editor',
    description:
      'Draw and refine closed contours with on-curve anchors, smooth and symmetric off-curve handles, exact de Casteljau segment splitting, winding direction checks, and full undo history.',
    outcome: 'SVG outline editing directly mapped to OpenType coordinate space',
    module: 'glyph-editor',
    actionLabel: 'Open Glyph Editor',
    span: 'lg:col-span-7',
    icon: PenTool,
  },
  {
    num: '02.',
    title: 'OpenType, TrueType & WOFF Compilation',
    description:
      'Compile active styles directly into installable .otf, .ttf, and zlib-compressed .woff binaries, export SVG font sheets and UFO JSON packages, or import existing binary fonts for editing.',
    outcome: 'Round-trip binary verification on every export',
    module: 'import-export',
    actionLabel: 'Open Export Studio',
    span: 'lg:col-span-5',
    icon: ArrowDownUp,
  },
  {
    num: '03.',
    title: 'Optical Spacing, Metrics & Kerning',
    description:
      'Balance left and right side bearings, adjust ascender, cap height, x-height, and descender guides, and tune character kerning pairs with live visual side-by-side proofing.',
    outcome: 'Real-time advance width and pair adjustment in font units',
    module: 'spacing-kerning',
    actionLabel: 'Open Kerning Studio',
    span: 'lg:col-span-5',
    icon: MoveHorizontal,
  },
  {
    num: '04.',
    title: 'Local-First Foundry Storage & Backups',
    description:
      'Every typeface lives in a clean local folder of JSON metadata, individual SVG glyph outlines, exported binaries, and rolling point-in-time backups — with zero databases or cloud lock-in.',
    outcome: 'Atomic disk writes paired with instant browser draft recovery',
    module: 'projects',
    actionLabel: 'Manage Local Projects',
    span: 'lg:col-span-7',
    icon: FolderKanban,
  },
];

const DELIVERABLES = [
  { label: 'Binary Formats', value: 'OpenType (.otf), TrueType (.ttf), WOFF 1.0 (.woff)' },
  { label: 'Source Interchange', value: 'SVG glyph paths, UFO-compatible JSON, project snapshots' },
  { label: 'Typography Proofing', value: 'Live CSS FontFace waterfall, pairing lab, PNG/SVG/PDF specimens' },
  { label: 'Storage Architecture', value: 'Zero database — local filesystem folders & browser recovery' },
  { label: 'Quality Assurance', value: 'Contour winding, metric bounds, coverage & binary round-trip checks' },
  { label: 'Python Companion', value: 'Zero-database Django & FontTools backend package included' },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  projects,
  activeProject,
  liveFontFamily,
  storageRoot,
  theme,
  currentUser,
  onToggleTheme,
  onRequireLogin,
  onLogout,
  onEnterStudio,
  onOpenProject,
  onCreateProject,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [metalImgFailed, setMetalImgFailed] = useState(false);
  const [specimenImgFailed, setSpecimenImgFailed] = useState(false);

  const [sampleText, setSampleText] = useState(
    'Sphinx of black quartz, judge my vow — 1849 & 2026'
  );
  const [sampleSize, setSampleSize] = useState(52);

  // Quick-Start Typeface Creation Form state
  const [familyName, setFamilyName] = useState('');
  const [designer, setDesigner] = useState('');
  const [classification, setClassification] =
    useState<FontProject['classification']>('Serif');
  const [seedTemplate, setSeedTemplate] = useState<'sans' | 'serif' | 'minimal'>('serif');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const totalGlyphs = projects.reduce((sum, p) => sum + p.glyphCount, 0);
  const totalStyles = projects.reduce((sum, p) => sum + p.styleCount, 0);
  const totalKerning = projects.reduce((sum, p) => sum + p.kerningCount, 0);

  const activeStyle =
    activeProject?.styles?.find((s) => s.id === activeProject.activeStyleId) ||
    activeProject?.styles?.[0] ||
    null;

  const guardAction = (reason: string, action: () => void | Promise<void>) => {
    if (!currentUser) {
      onRequireLogin(reason, action);
      return;
    }
    void action();
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const trimmedName = familyName.trim();
    const trimmedDesigner = designer.trim();
    if (trimmedName.length < 2) {
      setFormError('Enter a typeface name with at least 2 characters.');
      return;
    }
    if (!/^[a-zA-Z0-9\s\-_'.]+$/.test(trimmedName)) {
      setFormError('Typeface name may only contain letters, numbers, spaces, hyphens, and periods.');
      return;
    }

    const runCreate = async () => {
      setSubmitting(true);
      try {
        await onCreateProject({
          name: trimmedName,
          designer: trimmedDesigner || currentUser?.name || 'Independent Type Designer',
          foundry: 'TypeFoundry Local',
          classification,
          unitsPerEm: 1000,
          seedTemplate,
        });
        setFormSuccess(`Created "${trimmedName}" locally and opened it in the Glyph Editor.`);
        setFamilyName('');
        setDesigner('');
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Unable to create typeface project.');
      } finally {
        setSubmitting(false);
      }
    };

    if (!currentUser) {
      onRequireLogin(`Sign in to create "${trimmedName}" in your local studio.`, runCreate);
      return;
    }

    await runCreate();
  };

  return (
    <div className="min-h-screen w-full m-0 p-0 bg-[#FAF7F2] dark:bg-[#19161D] text-[#29252D] dark:text-[#F4EFE8] overflow-x-hidden">
      {/* Strict 3-Zone Top Bar Contract — Full-Bleed Edge-to-Edge */}
      <header className="sticky top-0 z-30 h-14 w-full flex items-center justify-between gap-8 px-6 bg-white/95 dark:bg-[#221E27]/95 backdrop-blur-sm border-b border-[#E5DFD6] dark:border-[#36303E]">
        {/* Zone 1: Single text wordmark */}
        <a
          href="#top"
          className="font-display text-lg font-semibold tracking-tight text-[#47334F] dark:text-[#F4EFE8] whitespace-nowrap shrink-0"
        >
          TypeFoundry
        </a>

        {/* Zone 2: 5 clean single-line text nav links */}
        <nav
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#655E6B] dark:text-[#ABA2B3]"
          aria-label="Landing Navigation"
        >
          <a
            href="#capabilities"
            className="hover:text-[#47334F] dark:hover:text-[#F4EFE8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Capabilities
          </a>
          <a
            href="#typefaces"
            className="hover:text-[#47334F] dark:hover:text-[#F4EFE8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Typefaces
          </a>
          <a
            href="#workflow"
            className="hover:text-[#47334F] dark:hover:text-[#F4EFE8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Workflow
          </a>
          <a
            href="#start-project"
            className="hover:text-[#47334F] dark:hover:text-[#F4EFE8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Create
          </a>
          <button
            type="button"
            onClick={() =>
              guardAction('Sign in to open the TypeFoundry workspace.', () =>
                onEnterStudio('dashboard')
              )
            }
            className="hover:text-[#47334F] dark:hover:text-[#F4EFE8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Workspace
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {currentUser ? (
            <button
              type="button"
              onClick={() => onEnterStudio('glyph-editor')}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white hover:bg-[#392840] dark:bg-[#EAE4F5] dark:text-[#29252D] dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Studio
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onRequireLogin('Sign in to access TypeFoundry Studio and save projects locally.', () =>
                  onEnterStudio('glyph-editor')
                )
              }
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white hover:bg-[#392840] dark:bg-[#EAE4F5] dark:text-[#29252D] dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* HERO: Full-Bleed Edge-to-Edge 2-Column Split (gap-0, flush left to right) */}
      <section
        id="top"
        className="w-full grid grid-cols-1 lg:grid-cols-12 gap-0 items-stretch border-b border-[#E5DFD6] dark:border-[#36303E]"
      >
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 flex flex-col justify-between bg-[#FAF7F2] dark:bg-[#19161D] border-b lg:border-b-0 lg:border-r border-[#E5DFD6] dark:border-[#36303E]">
          <div className="px-6 sm:px-10 lg:px-12 py-12 lg:py-16 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#655E6B] dark:text-[#ABA2B3]">
              <span>Font Design Studio · Local-First OpenType &amp; TrueType Environment</span>
              <div className="flex items-center gap-4">
                {currentUser ? (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    title={`Signed in as ${currentUser.email}`}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{currentUser.name} · Sign Out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onRequireLogin('Sign in or create a local designer account to continue.')
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#47334F] dark:text-[#D9A9B5] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#47334F] dark:text-[#D9A9B5] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  {theme === 'light' ? (
                    <>
                      <Moon className="w-3.5 h-3.5" />
                      <span>Dark Studio</span>
                    </>
                  ) : (
                    <>
                      <Sun className="w-3.5 h-3.5" />
                      <span>Ivory Studio</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <h1
              className="font-display font-semibold tracking-tight text-[#29252D] dark:text-[#F4EFE8] leading-[1.06]"
              style={{
                fontSize: 'clamp(2.35rem, 4.1vw, 3.85rem)',
                textWrap: 'balance',
              }}
            >
              Design, space, and compile usable typefaces on your own machine.
            </h1>

            <p className="text-base text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed max-w-xl">
              TypeFoundry brings together a precision cubic Bézier glyph editor, optical kerning
              tables, live browser FontFace proofing, and real OTF, TTF, and WOFF compilation —
              stored cleanly in local project folders with no database or external accounts.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() =>
                  guardAction('Sign in to open TypeFoundry Studio.', () =>
                    onEnterStudio('glyph-editor')
                  )
                }
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium rounded-lg bg-[#47334F] text-white hover:bg-[#392840] dark:bg-[#EAE4F5] dark:text-[#29252D] dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Font Studio</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  guardAction('Sign in to create a new typeface project.', () => {
                    document.getElementById('start-project')?.scrollIntoView({ behavior: 'smooth' });
                  })
                }
                className="px-5 py-3 text-sm font-medium rounded-lg border border-[#E5DFD6] dark:border-[#36303E] bg-white dark:bg-[#221E27] text-[#29252D] dark:text-[#F4EFE8] hover:bg-[#EAE4F5]/60 dark:hover:bg-[#362C42] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                New Typeface Project
              </button>
            </div>
          </div>

          {/* Flush Edge-to-Edge Active Specimen Strip inside Hero */}
          <div className="w-full border-t border-[#E5DFD6] dark:border-[#36303E] bg-white dark:bg-[#221E27] px-6 sm:px-10 lg:px-12 py-5">
            <div className="flex items-center justify-between gap-4 text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-2">
              <span>
                Active Local Family ·{' '}
                <strong className="font-medium text-[#29252D] dark:text-[#F4EFE8]">
                  {activeProject?.name || 'Aurelia Sans'}
                </strong>
                {activeStyle ? ` (${activeStyle.name})` : ''}
              </span>
              <span className="font-mono tabular-nums">{storageRoot}</span>
            </div>
            <div
              className="truncate text-[#29252D] dark:text-[#F4EFE8] leading-tight py-1"
              style={{
                fontFamily: `"${liveFontFamily}", "Fraunces", serif`,
                fontSize: 'clamp(1.75rem, 2.6vw, 2.5rem)',
              }}
            >
              Aurelia &amp; Vesper — ABCDEFG abcdefg 0123456789
            </div>
          </div>
        </div>

        {/* Right Full-Bleed Editorial Visual Column (flush to right edge, zero gap) */}
        <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-[540px] w-full bg-[#EAE4F5] dark:bg-[#221E27] overflow-hidden">
          {!heroImgFailed ? (
            <img
              src={HERO_IMG}
              alt="Independent typography foundry drafting table with printed serif specimen sheets, brass dividers, and drafting pen"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover block"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-gradient-to-br from-[#EAE4F5] to-[#D9A9B5]/40 dark:from-[#362C42] dark:to-[#221E27] text-[#47334F] dark:text-[#F4EFE8]">
              <span className="font-display text-7xl font-semibold">Aa</span>
              <span className="mt-2 text-xs">TypeFoundry Studio</span>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#19161D]/85 via-[#19161D]/35 to-transparent px-6 sm:px-8 py-5 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium">Drafting outlines to compiled binaries</span>
              <span className="font-mono tabular-nums text-white/80">
                1000 UPM · Cubic Bézier · OTF / TTF / WOFF
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-WIDTH KPI STRIP: Flush Edge-to-Edge, Zero Gap Between Columns */}
      <section
        aria-label="Local Workspace Statistics"
        className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 border-b border-[#E5DFD6] dark:border-[#36303E] bg-white dark:bg-[#221E27]"
      >
        {[
          {
            label: 'Local Typeface Families',
            value: String(projects.length),
            detail: 'Stored as JSON & SVG folders on disk',
          },
          {
            label: 'Designed Vector Glyphs',
            value: String(totalGlyphs),
            detail: 'Closed cubic Bézier outlines ready to edit',
          },
          {
            label: 'Configured Family Styles',
            value: `${totalStyles} styles · ${totalKerning} pairs`,
            detail: 'Weights, italics, and optical kerning',
          },
          {
            label: 'Integrated Studio Modules',
            value: '14 workspaces',
            detail: 'From glyph drawing to binary validation',
          },
        ].map((metric, idx) => (
          <div
            key={metric.label}
            className={`px-6 sm:px-8 py-6 border-[#E5DFD6] dark:border-[#36303E] ${
              idx < 3 ? 'lg:border-r' : ''
            } ${idx % 2 === 0 ? 'border-r lg:border-r' : ''} ${
              idx < 2 ? 'border-b lg:border-b-0' : ''
            }`}
          >
            <div className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">{metric.label}</div>
            <div className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold tabular-nums text-[#29252D] dark:text-[#F4EFE8]">
              {metric.value}
            </div>
            <div className="mt-1 text-xs text-[#655E6B] dark:text-[#ABA2B3]">{metric.detail}</div>
          </div>
        ))}
      </section>

      {/* SECTION 2: CAPABILITIES — Asymmetric Full-Bleed Bento Grid (gap-0 left to right) */}
      <section id="capabilities" className="w-full border-b border-[#E5DFD6] dark:border-[#36303E]">
        <div className="w-full px-6 sm:px-10 lg:px-12 py-10 border-b border-[#E5DFD6] dark:border-[#36303E] bg-[#FAF7F2] dark:bg-[#19161D] flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1.5">
              Core Engineering Modules
            </p>
            <h2
              className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#29252D] dark:text-[#F4EFE8]"
              style={{ textWrap: 'balance' }}
            >
              Every stage of typeface production in one workspace.
            </h2>
          </div>
          <button
            type="button"
            onClick={() =>
              guardAction('Sign in to explore all 14 studio modules.', () =>
                onEnterStudio('dashboard')
              )
            }
            className="text-sm font-medium text-[#47334F] dark:text-[#D9A9B5] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all 14 modules →
          </button>
        </div>

        {/* Asymmetric Flush 12-Column Grid */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-0 bg-white dark:bg-[#221E27]">
          {CAPABILITIES.map((cap, idx) => {
            const Icon = cap.icon;
            const isLeft = idx === 0 || idx === 2;
            const isTopRow = idx < 2;
            return (
              <article
                key={cap.num}
                className={`${cap.span} px-6 sm:px-10 lg:px-12 py-10 flex flex-col justify-between gap-6 border-[#E5DFD6] dark:border-[#36303E] ${
                  isLeft ? 'lg:border-r' : ''
                } ${isTopRow ? 'border-b' : 'border-b lg:border-b-0'} ${
                  idx === 1 || idx === 2
                    ? 'bg-[#FAF7F2]/60 dark:bg-[#19161D]/60'
                    : 'bg-white dark:bg-[#221E27]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
                      {cap.num}
                    </span>
                    <Icon className="w-4 h-4 text-[#47334F] dark:text-[#D9A9B5]" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                    {cap.title}
                  </h3>
                  <p className="text-sm text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed max-w-2xl">
                    {cap.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E5DFD6] dark:border-[#36303E] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">{cap.outcome}</span>
                  <button
                    type="button"
                    onClick={() =>
                      guardAction(`Sign in to open ${cap.title}.`, () => onEnterStudio(cap.module))
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#47334F] dark:text-[#D9A9B5] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{cap.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Full-Bleed Architectural Photographic Strip — Edge to Edge */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-0 items-stretch border-t border-[#E5DFD6] dark:border-[#36303E]">
          <div className="lg:col-span-8 min-h-[260px] lg:min-h-[340px] bg-[#29252D] overflow-hidden">
            {!metalImgFailed ? (
              <img
                src={METAL_IMG}
                alt="Precision metal movable letterpress type blocks locked in a steel composing chase"
                referrerPolicy="no-referrer"
                onError={() => setMetalImgFailed(true)}
                className="w-full h-full object-cover block"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-10 bg-[#29252D] text-[#FAF7F2]">
                <span className="font-display text-3xl">TYPE · FORM · CRAFT</span>
              </div>
            )}
          </div>
          <div className="lg:col-span-4 px-6 sm:px-10 py-10 bg-[#47334F] text-[#FAF7F2] flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs text-[#D9A9B5]">Craft &amp; Precision</p>
              <h3 className="font-display text-2xl font-semibold leading-snug">
                Built on real font tables, not mock vector canvases.
              </h3>
              <p className="text-sm text-[#EAE4F5]/85 leading-relaxed">
                Every glyph you draw compiles directly through OpenType path tables and zlib WOFF
                packing, then round-trip parses to confirm valid contour winding, metrics, and
                coverage before you download.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                guardAction('Sign in to inspect the Font Validator.', () =>
                  onEnterStudio('validation')
                )
              }
              className="self-start inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#FAF7F2] text-[#29252D] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Inspect Font Validator</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 3: LIVE INTERACTIVE SPECIMEN & LOCAL TYPEFACE LIBRARY (Full-Bleed, Zero Side Gaps) */}
      <section id="typefaces" className="w-full border-b border-[#E5DFD6] dark:border-[#36303E]">
        {/* Interactive Type Tester Header Bar */}
        <div className="w-full px-6 sm:px-10 lg:px-12 py-8 bg-[#FAF7F2] dark:bg-[#19161D] border-b border-[#E5DFD6] dark:border-[#36303E] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1">
              Interactive Proofing Bench
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
              Test the compiled local typefaces live.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Family switcher segmented buttons */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]">
              {projects.map((p) => {
                const isSelected = activeProject?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      guardAction(`Sign in to switch and inspect "${p.name}".`, () =>
                        onOpenProject(p.id)
                      )
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D]'
                        : 'text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8]'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>

            <label className="flex items-center gap-2.5 text-xs text-[#655E6B] dark:text-[#ABA2B3] whitespace-nowrap">
              <span>Size</span>
              <input
                type="range"
                min={24}
                max={96}
                value={sampleSize}
                onChange={(e) => setSampleSize(Number(e.target.value))}
                className="w-28 accent-[#47334F] dark:accent-[#D9A9B5]"
              />
              <span className="font-mono tabular-nums w-10 text-right">{sampleSize}px</span>
            </label>
          </div>
        </div>

        {/* Full-Width Live Typeface Input Surface */}
        <div className="w-full px-6 sm:px-10 lg:px-12 py-10 bg-white dark:bg-[#221E27] border-b border-[#E5DFD6] dark:border-[#36303E]">
          <textarea
            aria-label="Live typeface specimen input"
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            rows={2}
            spellCheck={false}
            style={{
              fontFamily: `"${liveFontFamily}", "Fraunces", serif`,
              fontSize: `${sampleSize}px`,
              lineHeight: 1.18,
            }}
            className="w-full bg-transparent text-[#29252D] dark:text-[#F4EFE8] resize-none focus:outline-none"
          />
        </div>

        {/* Flush Edge-to-Edge Vector Glyph Strip (gap-0, 12 columns across full screen) */}
        {activeProject && activeStyle && (
          <div className="w-full grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-0 bg-[#FAF7F2] dark:bg-[#19161D] border-b border-[#E5DFD6] dark:border-[#36303E]">
            {SPECIMEN_GLYPHS.map((ch, idx) => {
              const glyph = activeStyle.glyphs[String(ch.codePointAt(0))];
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() =>
                    guardAction(`Sign in to edit glyph "${ch}" in the Glyph Editor.`, () =>
                      onEnterStudio('glyph-editor')
                    )
                  }
                  title={`Edit glyph ${ch} in Glyph Editor`}
                  className={`aspect-square p-4 flex flex-col items-center justify-between bg-[#FAF7F2] dark:bg-[#19161D] hover:bg-[#EAE4F5]/70 dark:hover:bg-[#362C42] transition-colors cursor-pointer border-[#E5DFD6] dark:border-[#36303E] ${
                    idx < SPECIMEN_GLYPHS.length - 1 ? 'border-r' : ''
                  } border-b lg:border-b-0`}
                >
                  <span className="self-end text-[10px] font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
                    U+{ch.codePointAt(0)?.toString(16).toUpperCase().padStart(4, '0')}
                  </span>
                  <div className="w-full flex-1 flex items-center justify-center text-[#29252D] dark:text-[#F4EFE8]">
                    {glyph ? (
                      <GlyphSvg
                        contours={glyph.contours}
                        advanceWidth={glyph.advanceWidth}
                        metrics={activeProject.metrics}
                      />
                    ) : (
                      <span className="font-display text-2xl opacity-35">{ch}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Flush Full-Bleed Typeface Project Cards (gap-0 hairline split) */}
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-0 bg-white dark:bg-[#221E27]">
          {projects.map((p, idx) => (
            <div
              key={p.id}
              className={`px-6 sm:px-10 lg:px-12 py-8 flex flex-col justify-between gap-5 border-[#E5DFD6] dark:border-[#36303E] ${
                idx % 2 === 0 ? 'md:border-r' : ''
              } ${idx < projects.length - 2 ? 'border-b' : 'border-b md:border-b-0'}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                    {p.name}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#655E6B] dark:text-[#ABA2B3]">
                    <span>{p.classification}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.designer}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{p.glyphCount} glyphs</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{p.styleCount} styles</span>
                  </div>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
                  v{p.version}
                </span>
              </div>

              <div className="h-16 px-4 bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] rounded-lg flex items-center gap-1.5 overflow-hidden text-[#29252D] dark:text-[#F4EFE8]">
                {p.previewChars.map((ch) => {
                  const sample = p.sampleGlyphs[ch];
                  return (
                    <div key={ch} className="h-12 w-10 shrink-0">
                      {sample ? (
                        <GlyphSvg
                          contours={sample.contours}
                          advanceWidth={sample.advanceWidth}
                          metrics={p.metrics}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">
                  Updated {new Date(p.updatedAt).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      guardAction(`Sign in to open the specimen sheet for "${p.name}".`, () =>
                        onOpenProject(p.id, 'specimen-generator')
                      )
                    }
                    className="text-xs font-medium text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Specimen Sheet
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      guardAction(`Sign in to edit "${p.name}" in TypeFoundry Studio.`, () =>
                        onOpenProject(p.id, 'glyph-editor')
                      )
                    }
                    className="px-4 py-2 text-xs font-medium rounded-lg bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Edit in Studio
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: WORKFLOW, SPECIFICATIONS & QUICK-START FORM (Full-Bleed 2-Column Split, gap-0) */}
      <section
        id="workflow"
        className="w-full grid grid-cols-1 lg:grid-cols-12 gap-0 items-stretch border-b border-[#E5DFD6] dark:border-[#36303E]"
      >
        {/* Left: Specimen Editorial Photo + Technical Deliverables */}
        <div className="lg:col-span-6 flex flex-col border-b lg:border-b-0 lg:border-r border-[#E5DFD6] dark:border-[#36303E]">
          <div className="min-h-[260px] lg:min-h-[340px] w-full bg-[#EAE4F5] dark:bg-[#221E27] overflow-hidden border-b border-[#E5DFD6] dark:border-[#36303E]">
            {!specimenImgFailed ? (
              <img
                src={SPECIMEN_IMG}
                alt="Printed typography specimen books and alphabet proof sheets arranged on travertine stone"
                referrerPolicy="no-referrer"
                onError={() => setSpecimenImgFailed(true)}
                className="w-full h-full object-cover block"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-10 bg-[#EAE4F5] dark:bg-[#362C42]">
                <span className="font-display text-4xl text-[#47334F] dark:text-[#F4EFE8]">
                  Specimen Archive
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 bg-white dark:bg-[#221E27] divide-y divide-[#E5DFD6] dark:divide-[#36303E]">
            {DELIVERABLES.map((item) => (
              <div
                key={item.label}
                className="px-6 sm:px-10 lg:px-12 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs"
              >
                <span className="font-semibold text-[#29252D] dark:text-[#F4EFE8] whitespace-nowrap">
                  {item.label}
                </span>
                <span className="text-[#655E6B] dark:text-[#ABA2B3] sm:text-right">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Quick-Start Typeface Creation Form */}
        <div
          id="start-project"
          className="lg:col-span-6 px-6 sm:px-10 lg:px-12 py-12 lg:py-16 bg-[#FAF7F2] dark:bg-[#19161D] flex flex-col justify-center"
        >
          <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-2">Start a Local Project</p>
          <h2
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#29252D] dark:text-[#F4EFE8]"
            style={{ textWrap: 'balance' }}
          >
            Create a new typeface and begin drawing immediately.
          </h2>
          <p className="mt-3 text-sm text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed max-w-xl">
            Projects save straight to <span className="font-mono">{storageRoot}</span> with starter
            metrics, SVG outline folders, and full undo support.
          </p>

          <form onSubmit={handleQuickCreate} className="mt-8 space-y-5 max-w-xl" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="landing-family-name"
                  className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1.5"
                >
                  Typeface Family Name
                </label>
                <input
                  id="landing-family-name"
                  type="text"
                  required
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  placeholder="e.g. Meridien Serif"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F] dark:focus:border-[#D9A9B5]"
                />
              </div>

              <div>
                <label
                  htmlFor="landing-designer-name"
                  className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1.5"
                >
                  Designer Name
                </label>
                <input
                  id="landing-designer-name"
                  type="text"
                  value={designer}
                  onChange={(e) => setDesigner(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F] dark:focus:border-[#D9A9B5]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="landing-classification"
                  className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1.5"
                >
                  Classification
                </label>
                <select
                  id="landing-classification"
                  value={classification}
                  onChange={(e) =>
                    setClassification(e.target.value as FontProject['classification'])
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F]"
                >
                  <option value="Serif">Serif</option>
                  <option value="Sans-Serif">Sans-Serif</option>
                  <option value="Display">Display</option>
                  <option value="Monospace">Monospace</option>
                  <option value="Experimental">Experimental</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="landing-seed-template"
                  className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1.5"
                >
                  Starter Glyph Set
                </label>
                <select
                  id="landing-seed-template"
                  value={seedTemplate}
                  onChange={(e) =>
                    setSeedTemplate(e.target.value as 'sans' | 'serif' | 'minimal')
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F]"
                >
                  <option value="serif">Serif Skeleton (78 glyphs)</option>
                  <option value="sans">Sans-Serif Skeleton (78 glyphs)</option>
                  <option value="minimal">Blank Canvas (Space + .notdef)</option>
                </select>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#EAE4F5] dark:bg-[#362C42] border border-[#47334F]/20 text-xs text-[#47334F] dark:text-[#F4EFE8]"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium rounded-lg bg-[#47334F] text-white hover:bg-[#392840] dark:bg-[#EAE4F5] dark:text-[#29252D] dark:hover:bg-white disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{submitting ? 'Creating Project…' : 'Create Typeface & Open Editor'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  guardAction('Sign in to import an existing .ttf or .otf font file.', () =>
                    onEnterStudio('import-export')
                  )
                }
                className="px-4 py-3 text-xs font-medium text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Or import an existing .ttf / .otf file
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* QUIET FULL-BLEED FOOTER */}
      <footer className="w-full px-6 sm:px-10 lg:px-12 py-8 bg-white dark:bg-[#221E27] flex flex-wrap items-center justify-between gap-6 text-xs text-[#655E6B] dark:text-[#ABA2B3]">
        <div className="flex items-center gap-4">
          <span className="font-display text-base font-semibold text-[#47334F] dark:text-[#F4EFE8]">
            TypeFoundry
          </span>
          <span aria-hidden="true">·</span>
          <span>Local-First Font Design Studio</span>
        </div>

        <nav className="flex flex-wrap items-center gap-5" aria-label="Studio Shortcuts">
          {(
            [
              ['dashboard', 'Dashboard'],
              ['glyph-editor', 'Glyph Editor'],
              ['character-map', 'Character Map'],
              ['typography-preview', 'Preview'],
              ['import-export', 'Import & Export'],
              ['documentation', 'Documentation'],
            ] as Array<[StudioModule, string]>
          ).map(([mod, label]) => (
            <button
              key={mod}
              type="button"
              onClick={() =>
                guardAction(`Sign in to open ${label} in TypeFoundry Studio.`, () =>
                  onEnterStudio(mod)
                )
              }
              className="hover:text-[#29252D] dark:hover:text-[#F4EFE8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {label}
            </button>
          ))}
        </nav>

        <span className="font-mono tabular-nums">{storageRoot}</span>
      </footer>
    </div>
  );
};
