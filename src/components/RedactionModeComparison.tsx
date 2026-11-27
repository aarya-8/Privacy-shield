import React from 'react';
import { Check, EyeOff, KeyRound, ShieldAlert } from 'lucide-react';
import { CATEGORY_META, CATEGORY_ORDER } from '../engine/constants';
import { scanTextForPii } from '../engine/piiDetector';
import { applyRedaction, maskPartialValue } from '../engine/redactor';
import type { PiiCategory, RedactionMode, ScanResult } from '../types/pii';

interface RedactionModeComparisonProps {
  activeMode: RedactionMode;
  onSelectMode: (mode: RedactionMode) => void;
  scanResult: ScanResult | null;
}

const DEMO_SNIPPET =
  'rohan.deshmukh@gmail.com | +91 98765 43210 | ABCDE1234F | 4532-1111-2222-3336 | 4567 8912 3456 | 192.168.14.220';

export const RedactionModeComparison: React.FC<RedactionModeComparisonProps> = ({
  activeMode,
  onSelectMode,
  scanResult,
}) => {
  const referenceScan = React.useMemo(() => {
    if (scanResult && scanResult.matches.length > 0) {
      return scanResult;
    }
    return scanTextForPii(DEMO_SNIPPET);
  }, [scanResult]);

  const isLiveData = Boolean(scanResult && scanResult.matches.length > 0);

  const sampleByCategory = React.useMemo(() => {
    const map = new Map<PiiCategory, string>();
    for (const match of referenceScan.matches) {
      if (!map.has(match.category)) {
        map.set(match.category, match.value);
      }
    }
    const fallback: Record<PiiCategory, string> = {
      EMAIL: 'rohan.deshmukh@gmail.com',
      PHONE: '+91 98765 43210',
      IP: '192.168.14.220',
      PAN: 'ABCDE1234F',
      AADHAAR: '4567 8912 3456',
      CREDIT_CARD: '4532-1111-2222-3336',
    };
    for (const cat of CATEGORY_ORDER) {
      if (!map.has(cat)) {
        map.set(cat, fallback[cat]);
      }
    }
    return map;
  }, [referenceScan]);

  const pseudonymMap = React.useMemo(() => {
    const snippet = CATEGORY_ORDER.map((c) => sampleByCategory.get(c) ?? '').join(' | ');
    const miniScan = scanTextForPii(snippet);
    const out = applyRedaction(snippet, miniScan.matches, 'pseudonym');
    const byCat = new Map<PiiCategory, string>();
    for (const seg of out.segments) {
      if (seg.isRedacted && seg.category && !byCat.has(seg.category)) {
        byCat.set(seg.category, seg.text);
      }
    }
    return byCat;
  }, [sampleByCategory]);

  const modes: Array<{
    id: RedactionMode;
    title: string;
    subtitle: string;
    badge: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
    getTransformed: (cat: PiiCategory, original: string) => string;
  }> = [
    {
      id: 'full',
      title: 'Full Mask',
      subtitle: 'Maximum opacity — replaces every PII entity with an immutable tag.',
      badge: 'Zero Leakage',
      icon: EyeOff,
      accentClass: 'border-rose-400/35 bg-rose-500/12 text-rose-200',
      getTransformed: () => '[REDACTED]',
    },
    {
      id: 'partial',
      title: 'Partial Mask',
      subtitle: 'Obfuscates sensitive prefixes while keeping trailing context for triage.',
      badge: 'Ops & Support',
      icon: ShieldAlert,
      accentClass: 'border-[#00D9FF]/35 bg-[#00D9FF]/12 text-[#00D9FF]',
      getTransformed: (cat, original) => maskPartialValue(cat, original),
    },
    {
      id: 'pseudonym',
      title: 'Pseudonymization',
      subtitle: 'Deterministic placeholders — repeated entities always share one token.',
      badge: 'Analytics Safe',
      icon: KeyRound,
      accentClass: 'border-[#8B5CF6]/40 bg-[#8B5CF6]/14 text-purple-200',
      getTransformed: (cat) => pseudonymMap.get(cat) ?? `${CATEGORY_META[cat].pseudonymPrefix}_01`,
    },
  ];

  return (
    <section className="ps-card p-6">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold tracking-tight text-white sm:text-lg">
            Redaction Policy Matrix
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Side-by-side output preview for{' '}
            <strong className="text-slate-200">
              {isLiveData ? 'your active scan entities' : 'fictional sample PII'}
            </strong>
            . Select a card to switch policies live.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-3 py-1 text-[11px] font-semibold text-purple-200">
          Policy: {activeMode.toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {modes.map((mode) => {
          const Icon = mode.icon;
          const isActive = activeMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onSelectMode(mode.id)}
              className={`ps-card-interactive flex flex-col rounded-2xl border p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9FF]/60 ${
                isActive
                  ? 'border-[#00D9FF]/60 bg-gradient-to-b from-[#00D9FF]/12 via-[#0D1426] to-[#8B5CF6]/10 ring-1 ring-[#00D9FF]/25'
                  : 'border-white/10 bg-[#060A15]/75 hover:border-white/25'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className={`rounded-xl border p-2 ${mode.accentClass}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">{mode.title}</div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {mode.badge}
                    </div>
                  </div>
                </div>
                {isActive && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#00D9FF]/45 bg-[#00D9FF]/15 px-2 py-0.5 text-[10px] font-bold text-[#00D9FF]">
                    <Check className="h-3 w-3" /> Active
                  </span>
                )}
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-400">{mode.subtitle}</p>

              <div className="ps-inset mt-3.5 space-y-1.5 p-3 font-mono text-[11px]">
                {CATEGORY_ORDER.map((cat) => {
                  const meta = CATEGORY_META[cat];
                  const original = sampleByCategory.get(cat) ?? '';
                  const output = mode.getTransformed(cat, original);
                  return (
                    <div
                      key={cat}
                      className="flex items-center justify-between gap-2 border-b border-white/[0.05] pb-1 last:border-b-0 last:pb-0"
                    >
                      <span className="text-[10px] font-semibold uppercase text-slate-400">
                        {meta.shortLabel}
                      </span>
                      <span className="truncate rounded border border-[#00D9FF]/20 bg-[#00D9FF]/10 px-1.5 py-0.5 text-cyan-200">
                        {output}
                      </span>
                    </div>
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
