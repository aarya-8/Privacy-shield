import React, { useMemo, useState } from 'react';
import {
  GitCompareArrows,
  Copy,
  Check,
  Download,
  Lock,
  ShieldCheck,
  Table2,
  Code2,
  ArrowRight,
  Ban,
  Eye,
  EyeOff,
} from 'lucide-react';
import { CATEGORY_META } from '../engine/constants';
import { parseCsv } from '../engine/csvParser';
import { formatRedactedValue, PseudonymRegistry } from '../engine/redactor';
import {
  HighlightedOriginalText,
  HighlightedSanitizedText,
  PiiColorLegend,
} from './HighlightedText';
import type {
  FileFormat,
  RedactedOutput,
  RedactionMode,
  ScanResult,
} from '../types/pii';

interface ComparisonViewProps {
  format: FileFormat;
  redactionMode: RedactionMode;
  onChangeMode: (mode: RedactionMode) => void;
  scanResult: ScanResult | null;
  redactedOutput: RedactedOutput | null;
  onDownload: (targetFormat: FileFormat) => void;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  format,
  redactionMode,
  onChangeMode,
  scanResult,
  redactedOutput,
  onDownload,
}) => {
  const [copied, setCopied] = useState(false);
  const [csvTableView, setCsvTableView] = useState(false);
  const [revealOriginalInTrace, setRevealOriginalInTrace] = useState(false);

  const handleCopy = async () => {
    if (!redactedOutput?.sanitizedText) return;
    try {
      await navigator.clipboard.writeText(redactedOutput.sanitizedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API might be unavailable in restricted contexts
    }
  };

  const originalCsv =
    format === 'csv' && scanResult?.originalText ? parseCsv(scanResult.originalText) : null;
  const sanitizedCsv =
    format === 'csv' && redactedOutput?.sanitizedText
      ? parseCsv(redactedOutput.sanitizedText)
      : null;

  const transformationTrace = useMemo(() => {
    if (!scanResult || scanResult.matches.length === 0) return [];
    const registry = new PseudonymRegistry();
    return scanResult.matches.map((match) => {
      const sanitizedValue = formatRedactedValue(match, redactionMode, registry);
      return {
        id: match.id,
        category: match.category,
        originalValue: match.value,
        sanitizedValue,
        start: match.start,
      };
    });
  }, [scanResult, redactionMode]);

  return (
    <div className="space-y-5">
      {/* Header & Instant Mode Switcher */}
      <section className="ps-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-5 w-5 text-[#00D9FF]" />
              <h2 className="text-xl font-bold tracking-tight text-white">
                Side-by-Side Comparison
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Original payload remains strictly immutable on the left. Switch redaction policies
              to transform the sanitized output instantaneously.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/10 bg-[#060A15] p-1">
              {(
                [
                  { id: 'full', label: 'Full Mask' },
                  { id: 'partial', label: 'Partial Mask' },
                  { id: 'pseudonym', label: 'Pseudonym' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMode(m.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    redactionMode === m.id
                      ? 'border border-[#00D9FF]/45 bg-[#00D9FF]/18 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {format === 'csv' && (
              <button
                type="button"
                onClick={() => setCsvTableView((v) => !v)}
                className="ps-btn-secondary inline-flex items-center gap-1.5 border-[#8B5CF6]/40 px-3 py-2 text-xs font-semibold text-purple-200"
              >
                {csvTableView ? <Code2 className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}
                <span>{csvTableView ? 'Raw CSV Diff' : 'CSV Table View'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Comparison Telemetry Strip + Color Legend */}
        <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-4 lg:flex-row lg:items-center lg:justify-between">
          <PiiColorLegend counts={scanResult?.counts} />

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
            <span className="rounded-lg border border-white/10 bg-[#060A15] px-2.5 py-1 text-slate-300">
              Original: {scanResult?.originalText.length ?? 0} chars
            </span>
            <span className="rounded-lg border border-white/10 bg-[#060A15] px-2.5 py-1 text-[#00D9FF]">
              Sanitized: {redactedOutput?.sanitizedText.length ?? 0} chars
            </span>
            <span className="rounded-lg border border-[#10B981]/30 bg-[#10B981]/12 px-2.5 py-1 text-emerald-200">
              {redactedOutput?.redactionCount ?? 0} Masked
            </span>
            {(scanResult?.rejectedCreditCardCandidates ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/12 px-2.5 py-1 text-amber-200">
                <Ban className="h-3 w-3" />
                {scanResult?.rejectedCreditCardCandidates} Luhn Rejected
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Diff Panes */}
      {!csvTableView || format !== 'csv' ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {/* Left: Exposed Source Panel */}
          <section className="ps-card relative flex flex-col overflow-hidden border-rose-500/25 p-5">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-rose-500/80 via-rose-400/40 to-transparent" />
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-rose-400" />
                <span className="text-sm font-bold text-white">
                  Original Input (Immutable)
                </span>
              </div>
              <span className="rounded-full border border-rose-500/35 bg-rose-500/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-rose-200">
                {scanResult?.totalDetections ?? 0} PII Exposed
              </span>
            </div>

            <div className="ps-inset min-h-[380px] max-h-[540px] flex-1 overflow-auto p-4">
              <HighlightedOriginalText
                text={scanResult?.originalText ?? ''}
                matches={scanResult?.matches ?? []}
              />
            </div>
          </section>

          {/* Right: Protected Sanitized Panel */}
          <section className="ps-card relative flex flex-col overflow-hidden border-[#10B981]/30 p-5">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#10B981] via-[#00D9FF] to-transparent" />
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                <span className="text-sm font-bold text-white">
                  Sanitized Output ({redactionMode.toUpperCase()})
                </span>
              </div>
              <span className="rounded-full border border-[#10B981]/35 bg-[#10B981]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-200">
                {redactedOutput?.redactionCount ?? 0} Protected
              </span>
            </div>

            <div className="ps-inset min-h-[380px] max-h-[540px] flex-1 overflow-auto border-[#00D9FF]/20 p-4">
              <HighlightedSanitizedText segments={redactedOutput?.segments ?? []} />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!redactedOutput?.sanitizedText}
                className="ps-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#00D9FF]" />
                    <span>Copy Sanitized</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onDownload('txt')}
                disabled={!redactedOutput}
                className="ps-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5 text-[#00D9FF]" />
                <span>Download .TXT</span>
              </button>
              <button
                type="button"
                onClick={() => onDownload('csv')}
                disabled={!redactedOutput}
                className="ps-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download .CSV</span>
              </button>
            </div>
          </section>
        </div>
      ) : (
        /* Structured CSV Side-by-Side Table View */
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <section className="ps-card p-5">
            <h3 className="mb-3 text-sm font-bold text-rose-200">
              Original CSV Table (Headers & Quoted Commas Preserved)
            </h3>
            <div className="ps-inset max-h-[500px] overflow-auto">
              <table className="w-full border-collapse text-left font-mono text-xs">
                <thead className="bg-[#0D1426] text-slate-300">
                  <tr>
                    {originalCsv?.headers.map((h, i) => (
                      <th key={i} className="border-b border-white/10 px-3 py-2.5 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {originalCsv?.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="border-b border-white/5 hover:bg-white/[0.02]">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 text-slate-300">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="ps-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-emerald-200">
                Sanitized CSV Table ({redactionMode.toUpperCase()})
              </h3>
              <button
                type="button"
                onClick={() => onDownload('csv')}
                className="ps-btn-secondary inline-flex items-center gap-1.5 border-[#00D9FF]/35 px-3 py-1.5 text-xs font-semibold text-cyan-200"
              >
                <Download className="h-3.5 w-3.5 text-[#00D9FF]" />
                <span>Download CSV</span>
              </button>
            </div>
            <div className="ps-inset max-h-[500px] overflow-auto border-[#00D9FF]/25">
              <table className="w-full border-collapse text-left font-mono text-xs">
                <thead className="bg-[#0D1426] text-[#00D9FF]">
                  <tr>
                    {sanitizedCsv?.headers.map((h, i) => (
                      <th key={i} className="border-b border-white/10 px-3 py-2.5 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sanitizedCsv?.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="border-b border-white/5 hover:bg-white/[0.02]">
                      {row.map((cell, cIdx) => {
                        const origCell = originalCsv?.rows[rIdx]?.[cIdx] ?? cell;
                        const wasModified = origCell !== cell;
                        return (
                          <td
                            key={cIdx}
                            className={`px-3 py-2 ${
                              wasModified
                                ? 'bg-[#10B981]/12 font-semibold text-emerald-200'
                                : 'text-slate-300'
                            }`}
                          >
                            {cell}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Entity-by-Entity Transformation Trace & Luhn Rejections */}
      {scanResult && (transformationTrace.length > 0 || scanResult.rejectedCandidates.length > 0) && (
        <section className="ps-card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                Entity Transformation Trace ({transformationTrace.length} Redacted)
              </h3>
              <p className="text-xs text-slate-400">
                Inspect every entity transformation and verify Luhn-rejected false positives.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRevealOriginalInTrace((v) => !v)}
              className="ps-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300"
            >
              {revealOriginalInTrace ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-amber-300" />
                  <span>Hide Raw Values</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-[#00D9FF]" />
                  <span>Reveal Raw Values</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {transformationTrace.map((item) => {
              const meta = CATEGORY_META[item.category];
              return (
                <div
                  key={item.id}
                  className="ps-inset flex items-center justify-between gap-2 px-3 py-2 font-mono text-[11px]"
                >
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${meta.badgeClass}`}
                  >
                    {meta.shortLabel}
                  </span>
                  <span className="truncate text-slate-400">
                    {revealOriginalInTrace ? item.originalValue : `••• (${item.originalValue.length} chars)`}
                  </span>
                  <ArrowRight className="h-3 w-3 shrink-0 text-slate-500" />
                  <span className="truncate rounded border border-[#00D9FF]/25 bg-[#00D9FF]/12 px-1.5 py-0.5 font-semibold text-cyan-200">
                    {item.sanitizedValue}
                  </span>
                </div>
              );
            })}

            {scanResult.rejectedCandidates.map((rej, idx) => (
              <div
                key={`rej-${idx}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 font-mono text-[11px]"
              >
                <span className="shrink-0 rounded border border-amber-400/40 bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-200">
                  LUHN REJECTED
                </span>
                <span className="truncate text-amber-100 line-through">{rej.value}</span>
                <span className="truncate text-[10px] text-amber-200/80">Unmodified</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
