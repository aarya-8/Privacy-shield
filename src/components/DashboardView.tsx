import React from 'react';
import {
  Mail,
  Phone,
  Globe,
  FileBadge,
  Fingerprint,
  CreditCard,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Ban,
  Play,
  FileSpreadsheet,
  GitCompareArrows,
  Radar,
} from 'lucide-react';
import { CATEGORY_META, CATEGORY_ORDER } from '../engine/constants';
import type {
  PiiCategory,
  RedactedOutput,
  RedactionMode,
  ScanResult,
} from '../types/pii';
import type { NavTab } from './Sidebar';
import {
  HighlightedOriginalText,
  HighlightedSanitizedText,
  PiiColorLegend,
} from './HighlightedText';
import { RedactionModeComparison } from './RedactionModeComparison';
import { LuhnDemoPanel } from './LuhnDemoPanel';
import { PrivacyRiskGauge } from './PrivacyRiskGauge';
import { AnimatedNumber } from './AnimatedNumber';

interface DashboardViewProps {
  scanResult: ScanResult | null;
  redactedOutput: RedactedOutput | null;
  redactionCount: number;
  redactionMode: RedactionMode;
  onChangeMode: (mode: RedactionMode) => void;
  onNavigate: (tab: NavTab) => void;
  onLoadSampleAndScan: () => void;
  onLoadCsvSampleAndScan: () => void;
}

const CATEGORY_ICONS: Record<PiiCategory, React.ComponentType<{ className?: string }>> = {
  EMAIL: Mail,
  PHONE: Phone,
  IP: Globe,
  PAN: FileBadge,
  AADHAAR: Fingerprint,
  CREDIT_CARD: CreditCard,
};

const RISK_DESCRIPTIONS: Record<ScanResult['riskLevel'], string> = {
  LOW: 'Minimal or zero sensitive PII exposure detected in current payload.',
  MEDIUM: 'Contact or network identifiers detected. Sanitization recommended.',
  HIGH: 'Government IDs or financial data present. Redact before sharing.',
  CRITICAL: 'Multiple high-sensitivity identifiers (PAN, Aadhaar, Cards) exposed.',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  scanResult,
  redactedOutput,
  redactionCount,
  redactionMode,
  onChangeMode,
  onNavigate,
  onLoadSampleAndScan,
  onLoadCsvSampleAndScan,
}) => {
  const totalDetections = scanResult?.totalDetections ?? 0;
  const riskScore = scanResult?.riskScore ?? 0;
  const riskLevel = scanResult?.riskLevel ?? 'LOW';
  const rejectedCards = scanResult?.rejectedCreditCardCandidates ?? 0;

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner */}
      <section className="ps-card relative overflow-hidden p-6 sm:p-7">
        <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-[#00D9FF]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-[#8B5CF6]/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#00D9FF]/30 bg-[#00D9FF]/10 px-3 py-1 text-[11px] font-semibold text-[#00D9FF]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Zero-Egress Browser Privacy Engine</span>
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Real-Time PII Detection & Data Sanitization
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Audit unstructured logs, support tickets, and CSV exports inside your browser. Every
              entity match, Luhn mod-10 card validation, and redaction policy runs strictly in
              local memory.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onLoadSampleAndScan}
              className="ps-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-purple-100"
            >
              <Sparkles className="h-4 w-4 text-[#8B5CF6]" />
              <span>Run Sample Audit</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('scanner')}
              className="ps-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
            >
              <span>Open Scanner</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Primary KPI Telemetry Row + Privacy Risk Gauge */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* Total Detections */}
        <div className="ps-card ps-card-interactive relative overflow-hidden p-5">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#00D9FF]/80 to-transparent" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Detections
            </span>
            <span className="rounded-lg border border-[#00D9FF]/25 bg-[#00D9FF]/12 p-2 text-[#00D9FF]">
              <ShieldAlert className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <AnimatedNumber
              value={totalDetections}
              className="text-3xl font-extrabold tracking-tight text-white"
            />
            <span className="text-xs text-slate-400">PII entities</span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Detected across 6 Indian & global entity classes.
          </p>
        </div>

        {/* Redactions Applied */}
        <div className="ps-card ps-card-interactive relative overflow-hidden p-5">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#10B981]/80 to-transparent" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Redactions Applied
            </span>
            <span className="rounded-lg border border-[#10B981]/25 bg-[#10B981]/12 p-2 text-[#10B981]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <AnimatedNumber
              value={redactionCount}
              className="text-3xl font-extrabold tracking-tight text-white"
            />
            <span className="rounded-md border border-[#00D9FF]/30 bg-[#00D9FF]/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#00D9FF]">
              {redactionMode}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            100% of verified matches neutralized in output.
          </p>
        </div>

        {/* Luhn Filter Rejected */}
        <div className="ps-card ps-card-interactive relative overflow-hidden p-5">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#8B5CF6]/80 to-transparent" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Luhn Filter Rejected
            </span>
            <span className="rounded-lg border border-[#8B5CF6]/30 bg-[#8B5CF6]/15 p-2 text-purple-300">
              <Ban className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <AnimatedNumber
              value={rejectedCards}
              className="text-3xl font-extrabold tracking-tight text-white"
            />
            <span className="text-xs text-slate-400">false positives</span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Invalid 13–19 digit candidates rejected via mod-10.
          </p>
        </div>

        {/* Privacy Risk Gauge */}
        <div className="ps-card ps-card-interactive relative overflow-hidden p-5">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#10B981] via-[#F59E0B] to-rose-500" />
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Privacy Risk Gauge
            </span>
            <span className="font-mono text-[10px] text-slate-400">0–100 SCALE</span>
          </div>
          <PrivacyRiskGauge score={riskScore} level={riskLevel} />
        </div>
      </section>

      {/* Prominent Interactive Hackathon Demo Sandbox */}
      <section
        aria-label="Interactive Live Demo"
        className="ps-card relative overflow-hidden border-[#00D9FF]/25 p-6"
      >
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-200">
              <Play className="h-3 w-3 text-[#00D9FF]" />
              <span>Interactive Demo Sandbox</span>
            </div>
            <h3 className="mt-2 text-lg font-bold text-white">
              One-Click Fictional Incident & KYC Sanitization Demo
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Execute live detection across fictional emails, Indian phones, PANs, Aadhaar formats,
              IPv4 hosts, valid Luhn cards, and an invalid Luhn trap.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onLoadSampleAndScan}
              className="ps-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-wider"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Run Sample Audit (TXT)</span>
            </button>
            <button
              type="button"
              onClick={onLoadCsvSampleAndScan}
              className="ps-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-cyan-100"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#00D9FF]" />
              <span>Demo KYC CSV</span>
            </button>
          </div>
        </div>

        {scanResult && redactedOutput ? (
          <div className="mt-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <PiiColorLegend counts={scanResult.counts} />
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
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      redactionMode === m.id
                        ? 'border border-[#00D9FF]/45 bg-[#00D9FF]/18 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="ps-inset overflow-hidden border-rose-500/25">
                <div className="flex items-center justify-between border-b border-white/10 bg-rose-500/[0.06] px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-rose-300">
                  <span>Detected PII (Original Unmodified)</span>
                  <span className="tabular-nums">{scanResult.totalDetections} Flagged</span>
                </div>
                <div className="max-h-56 overflow-auto p-4">
                  <HighlightedOriginalText
                    text={scanResult.originalText}
                    matches={scanResult.matches}
                  />
                </div>
              </div>

              <div className="ps-inset overflow-hidden border-[#10B981]/30">
                <div className="flex items-center justify-between border-b border-white/10 bg-[#10B981]/[0.06] px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  <span>Sanitized Output ({redactionMode})</span>
                  <span className="tabular-nums">{redactedOutput.redactionCount} Masked</span>
                </div>
                <div className="max-h-56 overflow-auto p-4">
                  <HighlightedSanitizedText segments={redactedOutput.segments} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-400">
                Note: <code className="text-amber-300">4532-1111-2222-3339</code> stays untouched
                because it fails Luhn mod-10 validation.
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('scanner')}
                  className="ps-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200"
                >
                  <Radar className="h-3.5 w-3.5 text-[#00D9FF]" />
                  <span>Edit in Scanner</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('comparison')}
                  className="ps-btn-secondary inline-flex items-center gap-1.5 border-[#00D9FF]/35 px-3 py-1.5 text-xs font-semibold text-cyan-200"
                >
                  <GitCompareArrows className="h-3.5 w-3.5 text-[#00D9FF]" />
                  <span>Full Side-by-Side Diff</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="ps-inset mt-5 flex flex-col items-center justify-center border-dashed px-4 py-8 text-center">
            <p className="text-sm font-semibold text-slate-200">
              Ready for live inspection — volatile memory is currently empty.
            </p>
            <p className="mt-1 max-w-xl text-xs text-slate-400">
              Click <strong className="text-[#00D9FF]">Run Sample Audit (TXT)</strong> or{' '}
              <strong className="text-[#00D9FF]">Demo KYC CSV</strong> to watch real-time
              detection, Luhn filtering, and multi-mode redaction execute locally.
            </p>
          </div>
        )}
      </section>

      {/* Redaction Policy Matrix */}
      <RedactionModeComparison
        activeMode={redactionMode}
        onSelectMode={onChangeMode}
        scanResult={scanResult}
      />

      {/* Luhn Validation Lab */}
      <LuhnDemoPanel scanResult={scanResult} />

      {/* Entity Category Distribution & Chart */}
      <section className="ps-card p-6">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold tracking-tight text-white sm:text-lg">
              Entity Category Distribution
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Detection counts and proportional share across all six supported PII classes
            </p>
          </div>
          {scanResult && (
            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00D9FF] hover:text-cyan-200"
            >
              <span>Inspect Side-by-Side Diff</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Stacked Distribution Bar Chart */}
        <div className="ps-inset mb-5 p-3.5">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-400">
            <span>Composition Bar</span>
            <span className="font-mono tabular-nums text-slate-300">
              {totalDetections} Total Entities
            </span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800/90">
            {totalDetections === 0 ? (
              <div className="h-full w-full bg-slate-800" />
            ) : (
              CATEGORY_ORDER.map((category) => {
                const count = scanResult?.counts[category] ?? 0;
                if (count === 0) return null;
                const widthPct = (count / totalDetections) * 100;
                const meta = CATEGORY_META[category];
                return (
                  <div
                    key={category}
                    title={`${meta.label}: ${count} (${Math.round(widthPct)}%)`}
                    className={`h-full bg-gradient-to-r ${meta.barColor} transition-all duration-500 first:rounded-l-full last:rounded-r-full`}
                    style={{ width: `${widthPct}%` }}
                  />
                );
              })
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {CATEGORY_ORDER.map((category) => {
            const meta = CATEGORY_META[category];
            const Icon = CATEGORY_ICONS[category];
            const count = scanResult?.counts[category] ?? 0;
            const share =
              totalDetections > 0 ? Math.round((count / totalDetections) * 100) : 0;

            return (
              <div
                key={category}
                className="ps-inset ps-card-interactive p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${meta.badgeClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">
                        {meta.label}
                      </div>
                      <div className="truncate text-[11px] text-slate-400">
                        {meta.description}
                      </div>
                    </div>
                  </div>
                  <AnimatedNumber
                    value={count}
                    className="text-2xl font-extrabold text-white"
                  />
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Share of detections</span>
                    <span className="font-mono tabular-nums text-slate-300">{share}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${meta.barColor} transition-all duration-500`}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Risk Advisory Footer */}
        <div className="ps-inset mt-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 shrink-0 text-[#00D9FF]" />
            <p className="text-xs text-slate-300">{RISK_DESCRIPTIONS[riskLevel]}</p>
          </div>
          <span className="shrink-0 font-mono text-[11px] text-slate-400">
            {scanResult
              ? `Last scan: ${new Date(scanResult.scannedAt).toLocaleTimeString()}`
              : 'Awaiting first scan'}
          </span>
        </div>
      </section>
    </div>
  );
};
