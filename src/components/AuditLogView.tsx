import React from 'react';
import {
  FileClock,
  ShieldCheck,
  Download,
  Trash2,
  Radar,
  SlidersHorizontal,
  Upload,
  FileDown,
  Sparkles,
} from 'lucide-react';
import type { AuditActionType, AuditLogEntry } from '../types/pii';

interface AuditLogViewProps {
  entries: AuditLogEntry[];
  onClearLog: () => void;
}

const ACTION_BADGE: Record<
  AuditActionType,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  SCAN_COMPLETED: {
    label: 'Scan Completed',
    badgeClass: 'bg-[#00D9FF]/15 text-cyan-200 border-[#00D9FF]/40',
    icon: Radar,
  },
  MODE_CHANGED: {
    label: 'Mode Changed',
    badgeClass: 'bg-[#8B5CF6]/15 text-purple-200 border-[#8B5CF6]/40',
    icon: SlidersHorizontal,
  },
  FILE_IMPORTED: {
    label: 'File Imported',
    badgeClass: 'bg-indigo-500/15 text-indigo-200 border-indigo-400/40',
    icon: Upload,
  },
  FILE_DOWNLOADED: {
    label: 'File Downloaded',
    badgeClass: 'bg-[#10B981]/15 text-emerald-200 border-[#10B981]/40',
    icon: FileDown,
  },
  SAMPLE_LOADED: {
    label: 'Sample Loaded',
    badgeClass: 'bg-amber-500/15 text-amber-200 border-amber-400/40',
    icon: Sparkles,
  },
  DATA_CLEARED: {
    label: 'Data Purged',
    badgeClass: 'bg-rose-500/15 text-rose-200 border-rose-400/40',
    icon: Trash2,
  },
};

export const AuditLogView: React.FC<AuditLogViewProps> = ({ entries, onClearLog }) => {
  const handleExportAuditJson = () => {
    const payload = JSON.stringify(entries, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `privacyshield-audit-log-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <section className="ps-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <FileClock className="h-5 w-5 text-[#8B5CF6]" />
              <h2 className="text-xl font-bold tracking-tight text-white">
                Compliance Audit Log
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Immutable session telemetry recording scans, entity counts, policy switches, file
              imports, and exports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportAuditJson}
              disabled={entries.length === 0}
              className="ps-btn-secondary inline-flex items-center gap-1.5 border-[#00D9FF]/35 px-3.5 py-2 text-xs font-semibold text-cyan-200 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5 text-[#00D9FF]" />
              <span>Export Audit JSON</span>
            </button>
            <button
              type="button"
              onClick={onClearLog}
              disabled={entries.length === 0}
              className="ps-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-300 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Log</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#10B981]/30 bg-[#10B981]/[0.08] px-4 py-2.5 text-xs text-emerald-200">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" />
          <span>
            <strong>Zero-PII Policy Enforced:</strong> Original sensitive values and raw user text
            are strictly excluded from all audit entries.
          </span>
        </div>
      </section>

      <section className="ps-card p-5">
        {entries.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">
            No audit events recorded yet. Run a scan, change redaction modes, or import a file.
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => {
              const meta = ACTION_BADGE[entry.action];
              const Icon = meta.icon;
              return (
                <div
                  key={entry.id}
                  className="ps-inset flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.badgeClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {new Date(entry.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-slate-100">{entry.summary}</p>

                      {entry.details.counts && (
                        <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px] text-slate-300">
                          {Object.entries(entry.details.counts).map(([k, v]) => (
                            <span
                              key={k}
                              className="rounded border border-white/10 bg-white/5 px-2 py-0.5"
                            >
                              {k}: {v}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {typeof entry.details.totalDetections === 'number' && (
                    <div className="shrink-0 text-right font-mono text-xs tabular-nums text-[#00D9FF]">
                      {entry.details.totalDetections} detected
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
