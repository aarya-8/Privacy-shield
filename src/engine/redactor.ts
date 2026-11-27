import { CATEGORY_META } from './constants';
import type {
  PiiCategory,
  PiiMatch,
  RedactedOutput,
  RedactionMode,
  RedactionSegment,
} from '../types/pii';

/**
 * Stateful registry ensuring repeated normalized PII values receive the exact
 * same pseudonym placeholder (e.g., EMAIL_01, PHONE_01, PAN_01) across a document.
 */
export class PseudonymRegistry {
  private counters: Record<PiiCategory, number> = {
    EMAIL: 0,
    PHONE: 0,
    IP: 0,
    PAN: 0,
    AADHAAR: 0,
    CREDIT_CARD: 0,
  };

  private valueMap = new Map<string, string>();
  private occurrenceMap = new Map<string, { category: PiiCategory; placeholder: string; occurrences: number }>();

  getPlaceholder(match: PiiMatch): string {
    const compositeKey = `${match.category}:${match.normalizedKey}`;
    const existing = this.valueMap.get(compositeKey);
    if (existing) {
      const entry = this.occurrenceMap.get(compositeKey);
      if (entry) entry.occurrences += 1;
      return existing;
    }

    this.counters[match.category] += 1;
    const indexStr = String(this.counters[match.category]).padStart(2, '0');
    const prefix = CATEGORY_META[match.category].pseudonymPrefix;
    const placeholder = `${prefix}_${indexStr}`;

    this.valueMap.set(compositeKey, placeholder);
    this.occurrenceMap.set(compositeKey, {
      category: match.category,
      placeholder,
      occurrences: 1,
    });

    return placeholder;
  }

  getSummary(): Array<{ category: PiiCategory; placeholder: string; occurrences: number }> {
    return Array.from(this.occurrenceMap.values());
  }
}

export function maskPartialValue(category: PiiCategory, value: string): string {
  switch (category) {
    case 'EMAIL': {
      const atIdx = value.indexOf('@');
      if (atIdx <= 0) return '***';
      const local = value.slice(0, atIdx);
      const domain = value.slice(atIdx + 1);
      return `${local[0]}***@${domain}`;
    }
    case 'PHONE': {
      const digits = value.replace(/\D/g, '');
      const lastFour = digits.slice(-4);
      return `XXXXXX${lastFour}`;
    }
    case 'PAN': {
      const cleaned = value.trim().toUpperCase();
      return `XXXXX${cleaned.slice(5)}`;
    }
    case 'CREDIT_CARD': {
      const digits = value.replace(/\D/g, '');
      const lastFour = digits.slice(-4);
      return `XXXX-XXXX-XXXX-${lastFour}`;
    }
    case 'AADHAAR': {
      const digits = value.replace(/\D/g, '');
      const lastFour = digits.slice(-4);
      return `XXXX-XXXX-${lastFour}`;
    }
    case 'IP': {
      const octets = value.trim().split('.');
      if (octets.length === 4) {
        return `XXX.XXX.XXX.${octets[3]}`;
      }
      return 'XXX.XXX.XXX.XXX';
    }
  }
}

export function formatRedactedValue(
  match: PiiMatch,
  mode: RedactionMode,
  registry: PseudonymRegistry
): string {
  switch (mode) {
    case 'full':
      return '[REDACTED]';
    case 'partial':
      return maskPartialValue(match.category, match.value);
    case 'pseudonym':
      return registry.getPlaceholder(match);
  }
}

/**
 * Redacts detected matches in `text` using the selected redaction mode without
 * ever mutating the original input text.
 */
export function applyRedaction(
  text: string,
  matches: PiiMatch[],
  mode: RedactionMode,
  sharedRegistry?: PseudonymRegistry
): RedactedOutput {
  if (matches.length === 0) {
    return {
      sanitizedText: text,
      redactionCount: 0,
      segments: text ? [{ text, isRedacted: false }] : [],
      pseudonymMapSummary: [],
    };
  }

  const registry = sharedRegistry ?? new PseudonymRegistry();
  const segments: RedactionSegment[] = [];
  let cursor = 0;

  for (const match of matches) {
    if (match.start > cursor) {
      segments.push({
        text: text.slice(cursor, match.start),
        isRedacted: false,
      });
    }

    const replacement = formatRedactedValue(match, mode, registry);
    segments.push({
      text: replacement,
      isRedacted: true,
      category: match.category,
      originalLength: match.value.length,
    });

    cursor = match.end;
  }

  if (cursor < text.length) {
    segments.push({
      text: text.slice(cursor),
      isRedacted: false,
    });
  }

  return {
    sanitizedText: segments.map((s) => s.text).join(''),
    redactionCount: matches.length,
    segments,
    pseudonymMapSummary: mode === 'pseudonym' ? registry.getSummary() : [],
  };
}
