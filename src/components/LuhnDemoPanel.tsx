import React, { useState } from 'react';
import { CreditCard, CheckCircle2, XCircle, ShieldAlert, Calculator } from 'lucide-react';
import { inspectLuhn } from '../engine/piiDetector';
import type { ScanResult } from '../types/pii';

interface LuhnDemoPanelProps {
  scanResult: ScanResult | null;
}

const PRESET_CARDS = [
  { label: 'Valid Visa', value: '4532-1111-2222-3336' },
  { label: 'Invalid Checksum', value: '4532-1111-2222-3339' },
  { label: 'Valid Mastercard', value: '5425 2334 3010 9903' },
  { label: 'All Zeros (Blocked)', value: '0000-0000-0000-0000' },
];

export const LuhnDemoPanel: React.FC<LuhnDemoPanelProps> = ({ scanResult }) => {
  const [testInput, setTestInput] = useState('4532-1111-2222-3339');
  const inspection = inspectLuhn(testInput);

  const acceptedCards =
    scanResult?.matches.filter((m) => m.category === 'CREDIT_CARD') ?? [];
  const rejectedCards = scanResult?.rejectedCandidates ?? [];

  return (
    <section className="ps-card p-6">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-[#10B981]" />
            <h3 className="text-base font-bold tracking-tight text-white sm:text-lg">
              Luhn Mod-10 Validation Guard
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Blocks false positives on tracking codes & order IDs by rejecting any 13–19 digit
            sequence failing the Luhn checksum.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/12 px-3 py-1 text-[11px] font-semibold text-emerald-200">
          Zero False-Positive Filter
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Interactive Live Luhn Tester */}
        <div className="ps-inset p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            Interactive Checksum Verifier
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {PRESET_CARDS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setTestInput(preset.value)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  testInput === preset.value
                    ? 'border-[#00D9FF]/50 bg-[#00D9FF]/15 text-cyan-100'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="mt-3">
            <label htmlFor="luhn-tester-input" className="sr-only">
              Test card number for Luhn checksum
            </label>
            <input
              id="luhn-tester-input"
              type="text"
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              placeholder="Enter 13–19 digit candidate..."
              className="w-full rounded-xl border border-white/15 bg-[#0D1426] px-3.5 py-2.5 font-mono text-sm text-white transition-colors focus:border-[#00D9FF]/60 focus:outline-none"
            />
          </div>

          <div
            className={`mt-3 flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${
              inspection.valid
                ? 'border-[#10B981]/40 bg-[#10B981]/10'
                : 'border-rose-500/40 bg-rose-500/10'
            }`}
          >
            {inspection.valid ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            )}
            <div className="min-w-0 flex-1">
              <div
                className={`text-xs font-bold uppercase tracking-wider ${
                  inspection.valid ? 'text-emerald-200' : 'text-rose-200'
                }`}
              >
                {inspection.valid
                  ? 'ACCEPTED — Flagged & Redacted as CREDIT_CARD'
                  : 'REJECTED — Ignored (Not Treated as Credit Card)'}
              </div>
              <p className="mt-1 font-mono text-xs text-slate-200">{inspection.reason}</p>
            </div>
          </div>
        </div>

        {/* Active Scan Verification Evidence */}
        <div className="ps-inset p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Scan Verification Evidence
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              {scanResult ? 'From Active Scan' : 'Example Preview'}
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            <div className="rounded-xl border border-[#10B981]/25 bg-[#10B981]/[0.06] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                <CreditCard className="h-3.5 w-3.5" />
                <span>Luhn Verified Cards ({scanResult ? acceptedCards.length : 2})</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 font-mono text-xs">
                {(scanResult
                  ? acceptedCards.map((c) => `XXXX-XXXX-XXXX-${c.normalizedKey.slice(-4)}`)
                  : ['4532-1111-2222-3336 ✓', '5425 2334 3010 9903 ✓']
                ).map((item, idx) => (
                  <span
                    key={idx}
                    className="rounded-md border border-[#10B981]/35 bg-[#10B981]/15 px-2 py-0.5 text-emerald-100"
                  >
                    {item}
                  </span>
                ))}
                {scanResult && acceptedCards.length === 0 && (
                  <span className="text-xs text-slate-400">No valid cards in current scan.</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.06] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>
                  Rejected Non-Luhn Candidates ({scanResult ? rejectedCards.length : 1})
                </span>
              </div>
              <div className="mt-2 space-y-1.5 font-mono text-xs">
                {(scanResult
                  ? rejectedCards
                  : [
                      {
                        value: '4532-1111-2222-3339',
                        reason: 'Checksum failed (sum 63 mod 10 = 3 ≠ 0)',
                      },
                    ]
                ).map((rej, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-rose-100"
                  >
                    <span className="line-through decoration-rose-400/80">{rej.value}</span>
                    <span className="text-[10px] text-rose-200/90">{rej.reason}</span>
                  </div>
                ))}
                {scanResult && rejectedCards.length === 0 && (
                  <span className="text-xs text-slate-400">
                    No invalid card candidates encountered in current payload.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
