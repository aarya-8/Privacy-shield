import React from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  Radar,
  GitCompareArrows,
  FileClock,
  Lock,
  Trash2,
  Menu,
  X,
} from 'lucide-react';
import type { RedactionMode } from '../types/pii';

export type NavTab = 'dashboard' | 'scanner' | 'comparison' | 'audit';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  totalDetections: number;
  auditCount: number;
  redactionMode: RedactionMode;
  onClearAll: () => void;
  hasData: boolean;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    label: 'Command Center',
    sublabel: 'Telemetry & Risk',
    icon: LayoutDashboard,
  },
  {
    id: 'scanner',
    label: 'PII Scanner',
    sublabel: 'Text & CSV Engine',
    icon: Radar,
  },
  {
    id: 'comparison',
    label: 'Side-by-Side Diff',
    sublabel: 'Original vs Masked',
    icon: GitCompareArrows,
  },
  {
    id: 'audit',
    label: 'Audit Trail',
    sublabel: 'Zero-PII Event Log',
    icon: FileClock,
  },
];

const MODE_LABELS: Record<RedactionMode, string> = {
  full: 'Full Mask • [REDACTED]',
  partial: 'Partial Mask • X-Pattern',
  pseudonym: 'Pseudonym • TOKEN_01',
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  totalDetections,
  auditCount,
  redactionMode,
  onClearAll,
  hasData,
  mobileOpen,
  onToggleMobile,
}) => {
  const sidebarBody = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Brand Header */}
        <div className="mb-6 flex items-center justify-between px-1.5 pt-1">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#00D9FF]/35 bg-gradient-to-br from-[#00D9FF]/20 via-[#8B5CF6]/20 to-[#0D1426]">
              <ShieldCheck className="h-5 w-5 text-[#00D9FF]" />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#10B981] ring-2 ring-[#070B18] animate-pulse-glow" />
            </div>
            <div>
              <h1 className="text-[15px] font-bold tracking-wider text-white">
                PRIVACY<span className="text-[#00D9FF]">SHIELD</span>
              </h1>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8B5CF6]">
                SecOps Vault
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleMobile}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Section Label */}
        <div className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
          Workspace
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  if (mobileOpen) onToggleMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9FF]/60 ${
                  isActive
                    ? 'border border-[#00D9FF]/35 bg-gradient-to-r from-[#00D9FF]/14 via-[#8B5CF6]/10 to-transparent text-white'
                    : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`}
              >
                {/* Active left accent bar */}
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#00D9FF]" />
                )}

                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      isActive
                        ? 'border-[#00D9FF]/35 bg-[#00D9FF]/12 text-[#00D9FF]'
                        : 'border-white/5 bg-white/[0.03] text-slate-400 group-hover:border-white/10 group-hover:text-[#00D9FF]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold leading-tight">
                      {item.label}
                    </div>
                    <div className="truncate text-[11px] text-slate-400/85">
                      {item.sublabel}
                    </div>
                  </div>
                </div>

                {item.id === 'scanner' && totalDetections > 0 && (
                  <span className="ml-2 shrink-0 rounded-full border border-[#00D9FF]/35 bg-[#00D9FF]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#00D9FF] tabular-nums">
                    {totalDetections}
                  </span>
                )}
                {item.id === 'audit' && auditCount > 0 && (
                  <span className="ml-2 shrink-0 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-200 tabular-nums">
                    {auditCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Policy Card */}
        <div className="mt-6 rounded-xl border border-[#8B5CF6]/25 bg-[#0D1426] p-3.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-purple-300">
            <span>Active Redaction</span>
            <span className="h-2 w-2 rounded-full bg-[#00D9FF]" />
          </div>
          <p className="mt-1.5 text-xs font-semibold text-slate-100">
            {MODE_LABELS[redactionMode]}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            Source payload stays immutable in volatile memory.
          </p>
        </div>
      </div>

      {/* Security Status & Clear Data */}
      <div className="space-y-3 border-t border-white/10 pt-4">
        <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/[0.07] p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
            <span>Zero-Upload Guarantee</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-emerald-200/75">
            100% browser-resident execution. Zero network egress or persistent PII storage.
          </p>
        </div>

        <button
          type="button"
          onClick={onClearAll}
          disabled={!hasData}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-200 transition-all hover:border-rose-400/55 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Purge Session Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#0D1426]/95 px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#00D9FF]" />
          <span className="text-sm font-bold tracking-wider text-white">
            PRIVACY<span className="text-[#00D9FF]">SHIELD</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleMobile}
          className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-200 transition-colors hover:bg-white/10"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={onToggleMobile}
          />
          <aside className="relative z-10 h-full w-72 border-r border-white/10 bg-[#070B18]">
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:w-[272px] lg:shrink-0 lg:flex-col border-r border-white/10 bg-[#070B18]/95">
        {sidebarBody}
      </aside>
    </>
  );
};
