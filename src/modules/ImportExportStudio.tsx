import React, { useState } from 'react';
import { Download, Upload, CheckCircle2, AlertCircle, FileCode } from 'lucide-react';
import type { FontProject, FontStyleVariant } from '../types/font.ts';
import {
  downloadBase64File,
  exportFontFile,
  importFontBinary,
  type ExportResponse,
} from '../services/api.ts';

interface ImportExportStudioProps {
  project: FontProject;
  style: FontStyleVariant;
  onSelectStyle: (styleId: string) => void;
  onProjectImported: (proj: FontProject) => void;
}

export const ImportExportStudio: React.FC<ImportExportStudioProps> = ({
  project,
  style,
  onSelectStyle,
  onProjectImported,
}) => {
  const [exportingFormat, setExportingFormat] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<ExportResponse | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleExport = async (format: 'otf' | 'ttf' | 'woff' | 'svg' | 'ufo-json') => {
    setExportingFormat(format);
    setExportError(null);
    try {
      const result = await exportFontFile(project, style.id, format);
      setLastExport(result);
      downloadBase64File(result.base64, result.filename, result.mimeType);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExportingFormat(null);
    }
  };

  const handleImportBinaryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportError(null);
    setImportResult(null);

    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let bin = '';
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
      }
      const base64 = btoa(bin);
      const imported = await importFontBinary(file.name, base64);
      onProjectImported(imported);
      const count = Object.keys(imported.styles[0]?.glyphs || {}).length;
      setImportResult(
        `Imported "${imported.name}" (${count} glyphs, UPM ${imported.metrics.unitsPerEm}) into TypeFoundryProjects/${imported.id}/.`
      );
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse font binary.');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const exportFormats: Array<{
    id: 'otf' | 'ttf' | 'woff' | 'svg' | 'ufo-json';
    title: string;
    ext: string;
    desc: string;
  }> = [
    {
      id: 'otf',
      title: 'OpenType Font',
      ext: '.otf',
      desc: 'Cubic Bézier CFF binary with full cmap, OS/2, hhea, name, hmtx, and kern tables.',
    },
    {
      id: 'ttf',
      title: 'TrueType / SFNT Font',
      ext: '.ttf',
      desc: 'Desktop-installable OpenType SFNT binary verified via round-trip OpenType parser.',
    },
    {
      id: 'woff',
      title: 'Web Open Font Format',
      ext: '.woff',
      desc: 'W3C WOFF 1.0 webfont container compressed server-side with zlib.',
    },
    {
      id: 'svg',
      title: 'SVG Font Definition',
      ext: '.svg',
      desc: 'Standalone XML vector font containing glyph outlines and horizontal kerning.',
    },
    {
      id: 'ufo-json',
      title: 'UFO-Structured Bundle',
      ext: '.ufo.json',
      desc: 'Portable fontinfo, glyph contours, SVG paths, and kerning interchange bundle.',
    },
  ];

  return (
    <div className="h-full w-full overflow-y-auto px-4 py-5 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5DFD6] dark:border-[#36303E]">
        <div>
          <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1">
            Real Binary Font Compilation, Round-Trip Verification & Font Import
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
            Import & Export Studio
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#655E6B] dark:text-[#ABA2B3]">Target Style</span>
          <select
            value={style.id}
