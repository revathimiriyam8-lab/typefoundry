import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, CheckCircle2, AlertTriangle, XCircle, Info, ArrowRight } from 'lucide-react';
import type { FontProject, FontStyleVariant, ValidationReport } from '../types/font.ts';
import { validateProjectServer } from '../services/api.ts';

interface FontValidationProps {
  project: FontProject;
  style: FontStyleVariant;
  onJumpToGlyph: (unicode: number) => void;
}

export const FontValidation: React.FC<FontValidationProps> = ({
  project,
  style,
  onJumpToGlyph,
}) => {
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const runValidation = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await validateProjectServer(project, style.id);
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Validation failed.');
    } finally {
      setLoading(false);
    }
  }, [project, style.id]);

  useEffect(() => {
    runValidation();
  }, [runValidation]);

  const filteredIssues =
    report?.issues.filter((i) => categoryFilter === 'all' || i.category === categoryFilter) || [];

  return (
    <div className="h-full w-full overflow-y-auto px-4 py-5 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5DFD6] dark:border-[#36303E]">
        <div>
          <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1">
            Outline Topology, Metrics, Naming Tables & Round-Trip Binary Verification
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
            Font Validation
          </h1>
        </div>
        <button
          type="button"
          onClick={runValidation}
          disabled={loading}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D] whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Auditing…' : 'Run Full Audit'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {report && (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]">
              <div className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">Binary Compile Status</div>
              <div className="mt-1.5 flex items-center gap-2 font-semibold text-base">
                {report.valid ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-700 dark:text-emerald-400">Valid Binary</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                    <span className="text-red-700 dark:text-red-400">Errors Found</span>
                  </>
                )}
              </div>
              <div className="mt-1 text-[11px] font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
                {(report.compiledBytes / 1024).toFixed(2)} KB · {report.parsedGlyphCount} glyphs
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]">
              <div className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">Errors</div>
              <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-red-600 dark:text-red-400">
