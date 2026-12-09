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
            onChange={(e) => onSelectStyle(e.target.value)}
            className="px-3 py-1.5 font-medium rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]"
          >
            {project.styles.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.weightClass})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Export Real Font Binaries */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
            Compile & Export Usable Font Files
          </h2>
          <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mt-0.5">
            Generated files are written locally to{' '}
            <span className="font-mono">TypeFoundryProjects/{project.id}/exports/</span> and downloaded immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {exportFormats.map((fmt) => {
            const busy = exportingFormat === fmt.id;
            return (
              <div
                key={fmt.id}
                className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
                      {fmt.title}
                    </h3>
                    <span className="font-mono text-xs text-[#47334F] dark:text-[#D9A9B5]">
                      {fmt.ext}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed">
                    {fmt.desc}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleExport(fmt.id)}
                  className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white hover:bg-[#392840] dark:bg-[#EAE4F5] dark:text-[#29252D] dark:hover:bg-white disabled:opacity-50 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{busy ? 'Compiling…' : `Export ${fmt.ext.toUpperCase()}`}</span>
                </button>
              </div>
            );
          })}
        </div>

        {exportError && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{exportError}</span>
          </div>
        )}

        {lastExport && (
          <div className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#47334F]/40 dark:border-[#D9A9B5]/40 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#47334F] dark:text-[#D9A9B5]">
              <CheckCircle2 className="w-4 h-4" />
              <span>Compiled & Verified: {lastExport.filename}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono tabular-nums text-[11px] text-[#655E6B] dark:text-[#ABA2B3]">
              <div>Size: {(lastExport.byteLength / 1024).toFixed(2)} KB ({lastExport.byteLength} bytes)</div>
              <div>Local Path: {lastExport.savedPath}</div>
              {lastExport.validation && (
                <div>
                  Parsed Glyphs: {lastExport.validation.parsedGlyphCount} · Tables:{' '}
                  {lastExport.validation.tableTags.join(', ')}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      <hr className="border-[#E5DFD6] dark:border-[#36303E]" />

      {/* Import Existing Binary Font */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
              Import Existing Font Binary
            </h2>
            <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mt-1 max-w-2xl">
              Upload any <span className="font-mono">.ttf</span>, <span className="font-mono">.otf</span>, or{' '}
              <span className="font-mono">.woff</span> font file. TypeFoundry extracts all vector outlines (elevating TrueType quadratics to cubic Béziers), vertical metrics, Unicode mappings, and kerning pairs into a new local project.
            </p>
          </div>
          <label className="flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8] cursor-pointer hover:opacity-90 whitespace-nowrap">
            <Upload className="w-4 h-4" />
            <span>{importing ? 'Parsing Font Binary…' : 'Choose TTF / OTF / WOFF File'}</span>
            <input
              type="file"
              accept=".ttf,.otf,.woff,font/ttf,font/otf,font/woff"
              onChange={handleImportBinaryFile}
              disabled={importing}
              className="hidden"
            />
          </label>
        </div>

        {importResult && (
          <div className="p-3.5 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#47334F]/30 text-xs text-[#29252D] dark:text-[#F4EFE8] flex items-center gap-2">
            <FileCode className="w-4 h-4 text-[#47334F] dark:text-[#D9A9B5] shrink-0" />
            <span>{importResult}</span>
          </div>
        )}
        {importError && (
          <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-xs text-red-700 dark:text-red-300">
            {importError}
          </div>
        )}
      </section>
    </div>
  );
};
