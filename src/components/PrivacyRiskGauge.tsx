import React from 'react';
import { AnimatedNumber } from './AnimatedNumber';
import type { ScanResult } from '../types/pii';

interface PrivacyRiskGaugeProps {
  score: number;
  level: ScanResult['riskLevel'];
}

const LEVEL_CONFIG: Record<
  ScanResult['riskLevel'],
  { label: string; stroke: string; pill: string; glow: string }
> = {
  LOW: {
    label: 'LOW RISK',
    stroke: '#10B981',
    pill: 'border-[#10B981]/40 bg-[#10B981]/15 text-emerald-300',
    glow: 'rgba(16, 185, 129, 0.35)',
  },
  MEDIUM: {
    label: 'MODERATE',
    stroke: '#F59E0B',
    pill: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
    glow: 'rgba(245, 158, 11, 0.35)',
  },
  HIGH: {
    label: 'HIGH RISK',
    stroke: '#F97316',
    pill: 'border-orange-400/40 bg-orange-500/15 text-orange-300',
    glow: 'rgba(249, 115, 22, 0.35)',
  },
  CRITICAL: {
    label: 'CRITICAL',
    stroke: '#F43F5E',
    pill: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
    glow: 'rgba(244, 63, 94, 0.4)',
  },
};

export const PrivacyRiskGauge: React.FC<PrivacyRiskGaugeProps> = ({ score, level }) => {
  const clamped = Math.max(0, Math.min(100, score));
  const cfg = LEVEL_CONFIG[level];

  // Semicircle SVG geometry (radius 54, arc length pi * r)
  const radius = 54;
  const circumference = Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex w-full max-w-[190px] flex-col items-center">
        <svg
          viewBox="0 0 140 84"
          className="w-full overflow-visible"
          role="img"
          aria-label={`Privacy risk score ${clamped} out of 100, ${cfg.label}`}
        >
          <defs>
            <linearGradient id="psRiskArc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="45%" stopColor="#00D9FF" />
              <stop offset="75%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#F43F5E" />
            </linearGradient>
          </defs>

          {/* Background track arc */}
          <path
            d="M 16 70 A 54 54 0 0 1 124 70"
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth="10"
            strokeLinecap="round"
          />

          {/* Subtle tick marks */}
          {[0, 25, 50, 75, 100].map((tick) => {
            const angle = Math.PI - (tick / 100) * Math.PI;
            const x1 = 70 + 44 * Math.cos(angle);
            const y1 = 70 - 44 * Math.sin(angle);
            const x2 = 70 + 48 * Math.cos(angle);
            const y2 = 70 - 48 * Math.sin(angle);
            return (
              <line
                key={tick}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(148, 163, 184, 0.35)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            );
          })}

          {/* Active progress arc */}
          <path
            d="M 16 70 A 54 54 0 0 1 124 70"
            fill="none"
            stroke="url(#psRiskArc)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)',
              filter: `drop-shadow(0 0 6px ${cfg.glow})`,
            }}
          />
        </svg>

        {/* Center Readout */}
        <div className="-mt-9 flex flex-col items-center text-center">
          <div className="flex items-baseline gap-1">
            <AnimatedNumber
              value={clamped}
              className="text-3xl font-extrabold tracking-tight text-white"
            />
            <span className="text-xs font-medium text-slate-400">/100</span>
          </div>
          <span
            className={`mt-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${cfg.pill}`}
          >
            {cfg.label}
          </span>
        </div>
      </div>
    </div>
  );
};
