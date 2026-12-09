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
                {report.summary.errors}
              </div>
              <div className="text-[11px] text-[#655E6B] dark:text-[#ABA2B3]">Export blockers</div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]">
              <div className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">Warnings</div>
              <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                {report.summary.warnings}
              </div>
              <div className="text-[11px] text-[#655E6B] dark:text-[#ABA2B3]">Recommended fixes</div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]">
              <div className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">SFNT Tables Verified</div>
              <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#29252D] dark:text-[#F4EFE8]">
                {report.tableTags.length}
              </div>
              <div className="text-[11px] font-mono truncate text-[#655E6B] dark:text-[#ABA2B3]">
                {report.tableTags.join(', ') || 'None'}
              </div>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] w-fit text-xs">
            {['all', 'outlines', 'coverage', 'metrics', 'metadata', 'export'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-md capitalize font-medium ${
                  categoryFilter === cat
                    ? 'bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8]'
                    : 'text-[#655E6B] dark:text-[#ABA2B3]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Issues List */}
          <section className="rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] divide-y divide-[#E5DFD6] dark:divide-[#36303E]">
            {filteredIssues.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <div className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
                  All checks passed in this category
                </div>
                <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">
                  Outlines, metrics, naming tables, and round-trip OpenType binary parsing succeeded cleanly.
                </p>
              </div>
            ) : (
              filteredIssues.map((issue) => (
                <div key={issue.id} className="px-5 py-4 flex items-start justify-between gap-4 text-xs">
                  <div className="flex items-start gap-3">
                    {issue.severity === 'error' ? (
                      <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    ) : issue.severity === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-4 h-4 text-[#47334F] dark:text-[#D9A9B5] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                        {issue.title}
                      </div>
                      <p className="mt-0.5 text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed">
                        {issue.detail}
                      </p>
                      <div className="mt-1 text-[11px] text-[#655E6B] dark:text-[#ABA2B3] capitalize">
                        {issue.severity} · {issue.category}
                      </div>
                    </div>
                  </div>
                  {issue.glyphUnicode !== undefined && (
                    <button
                      type="button"
                      onClick={() => onJumpToGlyph(issue.glyphUnicode!)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8] font-medium whitespace-nowrap shrink-0"
                    >
                      <span>Inspect “{issue.glyphChar}”</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))
            )}
          </section>
        </>
      )}
    </div>
  );
};
