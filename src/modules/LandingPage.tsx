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
