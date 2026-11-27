import React from 'react';
import { CATEGORY_META, CATEGORY_ORDER } from '../engine/constants';
import type { CategoryCounts, PiiMatch, RedactionSegment } from '../types/pii';

interface PiiColorLegendProps {
  counts?: CategoryCounts;
}

export const PiiColorLegend: React.FC<PiiColorLegendProps> = ({ counts }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    {CATEGORY_ORDER.map((category) => {
      const meta = CATEGORY_META[category];
      const count = counts?.[category];
      return (
        <span
          key={category}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${meta.badgeClass}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          <span>{meta.shortLabel}</span>
          {typeof count === 'number' && (
            <span className="rounded bg-black/45 px-1 font-mono text-[10px] tabular-nums">
              {count}
            </span>
          )}
        </span>
      );
    })}
  </div>
);

interface HighlightedOriginalProps {
  text: string;
  matches: PiiMatch[];
}

export const HighlightedOriginalText: React.FC<HighlightedOriginalProps> = ({
  text,
  matches,
}) => {
  if (!text) {
    return (
      <div className="flex h-full min-h-[240px] items-center justify-center px-4 text-center text-sm text-slate-500">
        No input payload loaded. Paste text, upload a file, or launch a sample demo.
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-7 text-slate-200">
        {text}
      </pre>
    );
  }

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  matches.forEach((match, idx) => {
    if (match.start > cursor) {
      nodes.push(
        <span key={`plain-${idx}-${cursor}`}>{text.slice(cursor, match.start)}</span>
      );
    }

    const meta = CATEGORY_META[match.category];
    nodes.push(
      <mark
        key={match.id}
        title={`${meta.label} (${match.category}) — Detected PII`}
        className={`mx-0.5 inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-semibold transition-transform duration-150 hover:scale-[1.015] ${meta.highlightClass}`}
      >
        <span className="select-none rounded border border-white/15 bg-[#070B18]/85 px-1.5 py-0 text-[9px] font-extrabold uppercase tracking-wider text-white">
          {meta.shortLabel}
        </span>
        <span className="tracking-tight">{match.value}</span>
      </mark>
    );

    cursor = match.end;
  });

  if (cursor < text.length) {
    nodes.push(<span key={`tail-${cursor}`}>{text.slice(cursor)}</span>);
  }

  return (
    <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-7 text-slate-200">
      {nodes}
    </pre>
  );
};

interface HighlightedSanitizedProps {
  segments: RedactionSegment[];
}

export const HighlightedSanitizedText: React.FC<HighlightedSanitizedProps> = ({
  segments,
}) => {
  if (segments.length === 0) {
    return (
      <div className="flex h-full min-h-[240px] items-center justify-center px-4 text-center text-sm text-slate-500">
        Run a scan to inspect sanitized output.
      </div>
    );
  }

  return (
    <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-7 text-slate-200">
      {segments.map((seg, idx) => {
        if (!seg.isRedacted) {
          return <span key={`seg-${idx}`}>{seg.text}</span>;
        }
        const meta = seg.category ? CATEGORY_META[seg.category] : null;
        const isFullMask = seg.text === '[REDACTED]';
        return (
          <span
            key={`red-${idx}`}
            title={meta ? `Sanitized ${meta.label}` : 'Sanitized entity'}
            className={`mx-0.5 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-bold ${
              isFullMask
                ? 'border-[#10B981]/50 bg-[#10B981]/18 text-emerald-200'
                : 'border-[#00D9FF]/50 bg-[#00D9FF]/16 text-cyan-100'
            }`}
          >
            {seg.text}
          </span>
        );
      })}
    </pre>
  );
};
