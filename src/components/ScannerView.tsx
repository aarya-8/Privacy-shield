import React, { useRef, useState } from 'react';
import {
  Radar,
  Upload,
  FileText,
  FileSpreadsheet,
  Sparkles,
  Download,
  Trash2,
  Shield,
  Check,
  AlertTriangle,
  CloudUpload,
} from 'lucide-react';
import { CATEGORY_META, CATEGORY_ORDER } from '../engine/constants';
import { HighlightedOriginalText, PiiColorLegend } from './HighlightedText';
import { AnimatedNumber } from './AnimatedNumber';
import type {
  FileFormat,
  RedactedOutput,
  RedactionMode,
  ScanResult,
} from '../types/pii';

interface ScannerViewProps {
  inputText: string;
  onChangeInputText: (text: string) => void;
  format: FileFormat;
  onChangeFormat: (format: FileFormat) => void;
  sourceFileName: string | null;
  redactionMode: RedactionMode;
  onChangeMode: (mode: RedactionMode) => void;
  scanResult: ScanResult | null;
  redactedOutput: RedactedOutput | null;
  onAnalyze: () => void;
  onLoadSampleTxt: () => void;
  onLoadSampleCsv: () => void;
  onImportFile: (file: File) => void;
  onDownload: (targetFormat: FileFormat) => void;
  onClearAll: () => void;
  onOpenComparison: () => void;
}

const REDACTION_MODES: Array<{
  id: RedactionMode;
  title: string;
  badge: string;
  example: string;
  description: string;
}> = [
  {
    id: 'full',
    title: 'Full Mask',
    badge: 'Max Privacy',
    example: '[REDACTED]',
    description: 'Completely replaces every sensitive token with [REDACTED].',
  },
  {
    id: 'partial',
    title: 'Partial Mask',
    badge: 'Triage Ready',
    example: 'r***@gmail.com • XXXXXX3210 • XXXXX1234F',
    description: 'Masks sensitive prefixes while preserving recognizable suffixes.',
  },
  {
    id: 'pseudonym',
    title: 'Pseudonymization',
    badge: 'Deterministic',
    example: 'EMAIL_01 • PHONE_01 • PAN_01',
    description: 'Consistent deterministic tokens for repeated PII values.',
  },
];

export const ScannerView: React.FC<ScannerViewProps> = ({
  inputText,
  onChangeInputText,
  format,
  onChangeFormat,
  sourceFileName,
  redactionMode,
  onChangeMode,
  scanResult,
  redactedOutput,
  onAnalyze,
  onLoadSampleTxt,
  onLoadSampleCsv,
  onImportFile,
  onDownload,
  onClearAll,
  onOpenComparison,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isScanningPulse, setIsScanningPulse] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const triggerScanAnimation = () => {
    setIsScanningPulse(true);
    setTimeout(() => setIsScanningPulse(false), 650);
  };

  const handleFileSelection = (file: File | undefined) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.txt') && !lower.endsWith('.csv')) {
      setFileError('Unsupported file format. Please upload a .txt or .csv file.');
      return;
    }
    setFileError(null);
    triggerScanAnimation();
    onImportFile(file);
  };

  const handleAnalyzeClick = () => {
    triggerScanAnimation();
    onAnalyze();
  };

  return (
    <div className="space-y-6">
      {/* Top Controls & Redaction Mode Selector */}
      <section className="ps-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white">
              PII Text & File Scanner
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Paste raw text or upload <code className="text-[#00D9FF]">.txt</code> /{' '}
              <code className="text-[#00D9FF]">.csv</code> files. All scanning executes locally in
              browser memory.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                triggerScanAnimation();
                onLoadSampleTxt();
              }}
              className="ps-btn-secondary inline-flex items-center gap-1.5 border-[#8B5CF6]/40 px-3.5 py-2 text-xs font-semibold text-purple-200"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>Load Sample TXT</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerScanAnimation();
                onLoadSampleCsv();
              }}
              className="ps-btn-secondary inline-flex items-center gap-1.5 border-[#00D9FF]/40 px-3.5 py-2 text-xs font-semibold text-cyan-200"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#00D9FF]" />
              <span>Load Sample CSV</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="ps-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200"
            >
              <Upload className="h-3.5 w-3.5 text-[#00D9FF]" />
              <span>Upload .TXT / .CSV</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,text/plain,text/csv"
              className="hidden"
              onChange={(e) => {
                handleFileSelection(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {/* Redaction Mode Selection Cards */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {REDACTION_MODES.map((mode) => {
            const active = redactionMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChangeMode(mode.id)}
                className={`ps-card-interactive rounded-xl border p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9FF]/60 ${
                  active
                    ? 'border-[#00D9FF]/55 bg-gradient-to-br from-[#00D9FF]/14 via-[#0D1426] to-[#8B5CF6]/12 ring-1 ring-[#00D9FF]/25'
                    : 'border-white/10 bg-[#060A15]/75 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{mode.title}</span>
                    <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                      {mode.badge}
                    </span>
                  </div>
                  {active && (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#00D9FF]/20 text-[#00D9FF]">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                  {mode.description}
                </p>
                <div className="mt-2.5 truncate rounded-lg border border-white/10 bg-[#070B18] px-2.5 py-1.5 font-mono text-[11px] text-[#00D9FF]">
                  {mode.example}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Input Editor & Live Highlight Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Left: IDE-Grade Source Editor + Dropzone */}
        <section
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFileSelection(e.dataTransfer.files?.[0]);
          }}
          className={`ps-card relative flex flex-col overflow-hidden p-5 transition-colors ${
            isDragging ? 'border-[#00D9FF] ring-2 ring-[#00D9FF]/35' : ''
          }`}
        >
          {isDragging && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#070B18]/90 backdrop-blur-xs">
              <CloudUpload className="h-10 w-10 text-[#00D9FF]" />
              <p className="mt-2 text-sm font-bold text-white">
                Drop .TXT or .CSV File to Scan Locally
              </p>
              <p className="mt-1 text-xs text-slate-400">Zero server upload — File API RAM read</p>
            </div>
          )}

          {/* Editor Header */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-4 w-4 shrink-0 text-[#8B5CF6]" />
              <span className="text-sm font-bold text-white">Source Payload</span>
              {sourceFileName && (
                <span className="truncate rounded-md border border-[#00D9FF]/30 bg-[#00D9FF]/10 px-2 py-0.5 font-mono text-[11px] text-[#00D9FF]">
                  {sourceFileName}
                </span>
              )}
            </div>

            {/* Format Selector */}
            <div className="inline-flex rounded-lg border border-white/10 bg-[#060A15] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => onChangeFormat('txt')}
                className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                  format === 'txt'
                    ? 'bg-[#00D9FF]/20 text-[#00D9FF]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                TXT
              </button>
              <button
                type="button"
                onClick={() => onChangeFormat('csv')}
                className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                  format === 'csv'
                    ? 'bg-[#00D9FF]/20 text-[#00D9FF]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                CSV
              </button>
            </div>
          </div>

          {fileError && (
            <div className="mb-3 flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{fileError}</span>
            </div>
          )}

          {/* Code-style editor container */}
          <div className="ps-inset flex flex-1 flex-col overflow-hidden focus-within:border-[#00D9FF]/60">
            <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#0D1426]/80 px-3.5 py-2 text-[11px] text-slate-400">
              <span className="font-mono uppercase">{format} input buffer</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="font-semibold text-[#00D9FF] hover:underline"
              >
                Browse local file
              </button>
            </div>
            <textarea
              value={inputText}
              onChange={(e) => onChangeInputText(e.target.value)}
              placeholder="Paste unstructured text, application logs, or CSV content here — or drag & drop a .txt / .csv file..."
              spellCheck={false}
              className="min-h-[300px] w-full flex-1 resize-y bg-transparent p-4 font-mono text-[12.5px] leading-7 text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="font-mono text-[11px] tabular-nums text-slate-400">
              {inputText.length.toLocaleString()} chars •{' '}
              {inputText ? inputText.split(/\r?\n/).length : 0} lines
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onClearAll}
                disabled={!inputText && !scanResult}
                className="ps-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-300 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
              <button
                type="button"
                onClick={handleAnalyzeClick}
                disabled={!inputText.trim()}
                className="ps-btn-primary inline-flex items-center gap-2 px-5 py-2 text-xs uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Radar className="h-4 w-4" />
                <span>Analyze Text</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right: Highlighted Detections Preview */}
        <section className="ps-card relative flex flex-col overflow-hidden p-5">
          {/* Subtle scanning progress beam when triggered */}
          {isScanningPulse && (
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-white/5">
              <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-[#00D9FF] to-transparent animate-scan-beam" />
            </div>
          )}

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#00D9FF]" />
              <span className="text-sm font-bold text-white">Detected PII Highlights</span>
            </div>
            {scanResult && (
              <span className="rounded-full border border-[#00D9FF]/35 bg-[#00D9FF]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#00D9FF]">
                {scanResult.totalDetections} matches • {scanResult.rejectedCreditCardCandidates} Luhn
                rejected
              </span>
            )}
          </div>

          <div className="mb-3">
            <PiiColorLegend counts={scanResult?.counts} />
          </div>

          <div className="ps-inset min-h-[300px] max-h-[430px] flex-1 overflow-auto p-4">
            <HighlightedOriginalText
              text={scanResult?.originalText ?? ''}
              matches={scanResult?.matches ?? []}
            />
          </div>

          {/* Export Actions */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onOpenComparison}
              disabled={!scanResult}
              className="text-xs font-semibold text-[#00D9FF] hover:underline disabled:opacity-40"
            >
              View Side-by-Side Comparison →
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onDownload('txt')}
                disabled={!redactedOutput}
                className="ps-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5 text-[#00D9FF]" />
                <span>Download .TXT</span>
              </button>
              <button
                type="button"
                onClick={() => onDownload('csv')}
                disabled={!redactedOutput}
                className="ps-btn-secondary inline-flex items-center gap-1.5 border-[#00D9FF]/40 px-3 py-2 text-xs font-semibold text-cyan-200 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5 text-[#00D9FF]" />
                <span>Download .CSV</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Entity Category Counters & Pseudonym Legend */}
      {scanResult && (
        <section className="ps-card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">
              Detected Entity Categories & Counts
            </h3>
            <span className="font-mono text-xs text-slate-400">
              Risk Score: <strong className="text-white">{scanResult.riskScore}/100</strong> (
              {scanResult.riskLevel})
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORY_ORDER.map((category) => {
              const meta = CATEGORY_META[category];
              const count = scanResult.counts[category];
              return (
                <div
                  key={category}
                  className={`rounded-xl border p-3 transition-colors ${
                    count > 0 ? meta.badgeClass : 'border-white/10 bg-[#060A15]/70 text-slate-400'
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider">
                    {meta.shortLabel}
                  </div>
                  <AnimatedNumber value={count} className="mt-1 block text-2xl font-extrabold" />
                </div>
              );
            })}
          </div>

          {redactionMode === 'pseudonym' &&
            redactedOutput &&
            redactedOutput.pseudonymMapSummary.length > 0 && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
                  Deterministic Pseudonym Mapping (Repeated Values Share Identical Tokens)
                </h4>
                <div className="flex flex-wrap gap-2">
                  {redactedOutput.pseudonymMapSummary.map((entry) => (
                    <span
                      key={entry.placeholder}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2.5 py-1 font-mono text-xs text-purple-200"
                    >
                      <span>{entry.placeholder}</span>
                      <span className="rounded bg-black/45 px-1.5 py-0.5 text-[10px] text-[#00D9FF]">
                        ×{entry.occurrences}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
        </section>
      )}
    </div>
  );
};
