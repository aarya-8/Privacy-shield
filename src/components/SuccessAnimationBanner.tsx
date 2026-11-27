import React from 'react';
import { ShieldCheck, Sparkles, GitCompareArrows, X, Ban } from 'lucide-react';
import type { RedactionMode } from '../types/pii';

interface SuccessAnimationBannerProps {
  visible: boolean;
  totalDetections: number;
  rejectedCount: number;
  mode: RedactionMode;
  onDismiss: () => void;
  onOpenComparison: () => void;
}

export const SuccessAnimationBanner: React.FC<SuccessAnimationBannerProps> = ({
  visible,
  totalDetections,
  rejectedCount,
  mode,
  onDismiss,
  onOpenComparison,
}) => {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-success-pop relative overflow-hidden rounded-2xl border border-[#10B981]/45 bg-gradient-to-r from-[#10B981]/15 via-[#0D1426] to-[#00D9FF]/12 p-4 shadow-lg"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent animate-scan-sweep" />

      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#10B981]/45 bg-[#10B981]/20">
            <span className="absolute inset-0 rounded-xl border border-[#10B981]/60 animate-shield-ripple" />
            <ShieldCheck className="h-5 w-5 text-[#10B981]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-white">
                Sanitization Verified — Local Shield Applied
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/35 bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                <Sparkles className="h-3 w-3" />
                {mode} mode
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              Neutralized <strong className="text-emerald-300 tabular-nums">{totalDetections}</strong>{' '}
              verified PII entities in volatile browser memory.
              {rejectedCount > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 text-amber-200">
                  <Ban className="inline h-3 w-3 text-amber-300" />
                  {rejectedCount} invalid card candidate{rejectedCount > 1 ? 's' : ''} rejected via
                  Luhn.
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenComparison}
            className="ps-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-cyan-100"
          >
            <GitCompareArrows className="h-3.5 w-3.5 text-[#00D9FF]" />
            <span>Inspect Diff</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Dismiss success notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
