import React from 'react';
import {
  Upload,
  ScanSearch,
  Tags,
  ShieldCheck,
  Download,
  Check,
  ChevronRight,
} from 'lucide-react';
import type { NavTab } from './Sidebar';

interface WorkflowPipelineProps {
  hasInput: boolean;
  hasScan: boolean;
  totalDetections: number;
  hasSanitized: boolean;
  hasExported: boolean;
  onNavigate: (tab: NavTab) => void;
}

export const WorkflowPipeline: React.FC<WorkflowPipelineProps> = ({
  hasInput,
  hasScan,
  totalDetections,
  hasSanitized,
  hasExported,
  onNavigate,
}) => {
  const stages: Array<{
    id: string;
    label: string;
    detail: string;
    done: boolean;
    active: boolean;
    icon: React.ComponentType<{ className?: string }>;
    targetTab: NavTab;
  }> = [
    {
      id: 'upload',
      label: 'Upload',
      detail: hasInput ? 'Payload ready' : 'Paste or drop',
      done: hasInput,
      active: !hasInput,
      icon: Upload,
      targetTab: 'scanner',
    },
    {
      id: 'detect',
      label: 'Detect',
      detail: hasScan ? 'Luhn + Regex OK' : 'Pattern scan',
      done: hasScan,
      active: hasInput && !hasScan,
      icon: ScanSearch,
      targetTab: 'scanner',
    },
    {
      id: 'classify',
      label: 'Classify',
      detail: hasScan ? `${totalDetections} tagged` : '6 PII classes',
      done: hasScan,
      active: false,
      icon: Tags,
      targetTab: 'dashboard',
    },
    {
      id: 'sanitize',
      label: 'Sanitize',
      detail: hasSanitized ? 'Masked safely' : 'Apply policy',
      done: hasSanitized,
      active: hasScan && !hasSanitized,
      icon: ShieldCheck,
      targetTab: 'comparison',
    },
    {
      id: 'export',
      label: 'Export',
      detail: hasExported ? 'Downloaded' : 'TXT / CSV',
      done: hasExported,
      active: hasSanitized && !hasExported,
      icon: Download,
      targetTab: 'comparison',
    },
  ];

  return (
    <div className="border-b border-white/[0.08] bg-[#090F20]/90 px-4 py-2.5 sm:px-8">
      <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto pb-0.5 sm:pb-0">
        <span className="hidden shrink-0 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 md:inline">
          Pipeline
        </span>
        <div className="flex flex-1 items-center gap-1.5 sm:gap-2">
          {stages.map((stage, idx) => {
            const Icon = stage.icon;
            return (
              <React.Fragment key={stage.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(stage.targetTab)}
                  className={`flex min-w-fit items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9FF]/60 ${
                    stage.done
                      ? 'border-[#10B981]/35 bg-[#10B981]/10 text-emerald-200 hover:bg-[#10B981]/20'
                      : stage.active
                        ? 'border-[#00D9FF]/45 bg-[#00D9FF]/12 text-cyan-100'
                        : 'border-white/10 bg-[#0D1426]/80 text-slate-400 hover:border-white/20 hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      stage.done
                        ? 'bg-[#10B981]/20 text-[#10B981]'
                        : stage.active
                          ? 'bg-[#00D9FF]/20 text-[#00D9FF]'
                          : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {stage.done ? <Check className="h-3 w-3" /> : <Icon className="h-3 w-3" />}
                  </span>
                  <div className="leading-none">
                    <div className="text-[11px] font-semibold">{stage.label}</div>
                    <div className="hidden text-[10px] opacity-75 xl:block">{stage.detail}</div>
                  </div>
                </button>
                {idx < stages.length - 1 && (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
