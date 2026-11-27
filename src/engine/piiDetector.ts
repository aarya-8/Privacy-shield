import { CATEGORY_META, createEmptyCounts } from './constants';
import type {
  CategoryCounts,
  LuhnInspection,
  PiiCategory,
  PiiMatch,
  RejectedCardCandidate,
  ScanResult,
} from '../types/pii';

/**
 * Inspects a numeric string using the Luhn (mod 10) checksum algorithm and
 * returns detailed reasoning for UI diagnostics and rejection badges.
 */
export function inspectLuhn(rawValue: string): LuhnInspection {
  const digits = rawValue.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) {
    return {
      digits,
      valid: false,
      reason: `Invalid length (${digits.length} digits; requires 13–19)`,
      sum: null,
      remainder: null,
    };
  }

  if (/^(\d)\1+$/.test(digits)) {
    return {
      digits,
      valid: false,
      reason: 'Degenerate repeated-digit sequence rejected',
      sum: null,
      remainder: null,
    };
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = digits.charCodeAt(i) - 48;
    if (digit < 0 || digit > 9) {
      return {
        digits,
        valid: false,
        reason: 'Contains non-numeric characters',
        sum: null,
        remainder: null,
      };
    }

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  const remainder = sum % 10;
  const valid = remainder === 0;

  return {
    digits,
    valid,
    reason: valid
      ? `Checksum passed (sum ${sum} mod 10 = 0)`
      : `Checksum failed (sum ${sum} mod 10 = ${remainder} ≠ 0)`,
    sum,
    remainder,
  };
}

/**
 * Validates a numeric string using the Luhn (mod 10) checksum algorithm.
 * Rejects strings shorter than 13 or longer than 19 digits, as well as
 * trivial repeated-digit sequences such as 0000000000000000.
 */
export function isValidLuhn(rawValue: string): boolean {
  return inspectLuhn(rawValue).valid;
}

/**
 * Normalizes a matched PII entity into a canonical key so repeated values
 * (even formatted slightly differently, e.g., uppercase email or hyphenated card)
 * receive the same pseudonym placeholder.
 */
export function normalizePiiKey(category: PiiCategory, value: string): string {
  switch (category) {
    case 'EMAIL':
      return value.trim().toLowerCase();
    case 'PHONE': {
      const digits = value.replace(/\D/g, '');
      return digits.slice(-10);
    }
    case 'IP':
      return value.trim();
    case 'PAN':
      return value.trim().toUpperCase();
    case 'AADHAAR':
      return value.replace(/\D/g, '');
    case 'CREDIT_CARD':
      return value.replace(/\D/g, '');
  }
}

interface CandidateMatch {
  category: PiiCategory;
  value: string;
  start: number;
  end: number;
  priority: number;
}

const PRIORITY_ORDER: Record<PiiCategory, number> = {
  CREDIT_CARD: 6,
  EMAIL: 5,
  PAN: 4,
  AADHAAR: 3,
  PHONE: 2,
  IP: 1,
};

const EMAIL_REGEX = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;

// Supports: +91 9876543210, +91-98765-43210, +919876543210, 91 9876543210, 09876543210, 98765 43210, 98765-43210, 9876543210
const INDIAN_PHONE_REGEX =
  /(?<![\dA-Za-z])(?:\+91[\s-]?|91[\s-]|0)?[6-9]\d{4}[\s-]?\d{5}(?![\dA-Za-z])/g;

// Strict IPv4 octets (0-255)
const IPV4_REGEX =
  /(?<![\d.])(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}(?![\d.])/g;

// Indian PAN: 5 uppercase letters, 4 digits, 1 uppercase letter
const PAN_REGEX = /(?<![A-Z0-9])[A-Z]{5}[0-9]{4}[A-Z](?![A-Z0-9])/g;

// Aadhaar: XXXX XXXX XXXX | XXXX-XXXX-XXXX | XXXXXXXXXXXX
const AADHAAR_REGEX = /(?<![\d-])(?:\d{4}[\s-]\d{4}[\s-]\d{4}|\d{12})(?![\d-])/g;

// Credit card candidate: 13 to 19 digits optionally grouped by spaces or hyphens
const CREDIT_CARD_REGEX = /(?<![\d-])(?:\d[\s-]?){12,18}\d(?![\d-])/g;

function collectMatches(
  text: string,
  regex: RegExp,
  category: PiiCategory,
  candidates: CandidateMatch[],
  validator?: (matchText: string) => boolean,
  onReject?: (matchText: string) => void
): void {
  regex.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const value = match[0];
    if (validator && !validator(value)) {
      onReject?.(value);
      continue;
    }
    candidates.push({
      category,
      value,
      start: match.index,
      end: match.index + value.length,
      priority: PRIORITY_ORDER[category],
    });
  }
}

/**
 * Resolves overlapping candidates deterministically:
 * higher category priority wins, then longer match length, then earlier index.
 */
function resolveOverlaps(candidates: CandidateMatch[]): PiiMatch[] {
  const sorted = [...candidates].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: CandidateMatch[] = [];
  for (const candidate of sorted) {
    const overlaps = accepted.some(
      (item) => candidate.start < item.end && candidate.end > item.start
    );
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  accepted.sort((a, b) => a.start - b.start);

  return accepted.map((item, idx) => ({
    id: `pii-${idx + 1}-${item.category}-${item.start}`,
    category: item.category,
    value: item.value,
    start: item.start,
    end: item.end,
    normalizedKey: normalizePiiKey(item.category, item.value),
  }));
}

export function calculateRiskProfile(counts: CategoryCounts): {
  riskScore: number;
  riskLevel: ScanResult['riskLevel'];
} {
  let rawScore = 0;
  (Object.keys(counts) as PiiCategory[]).forEach((cat) => {
    const count = counts[cat];
    if (count > 0) {
      // Base weight for presence + diminishing increment for repeated items
      rawScore += CATEGORY_META[cat].riskWeight + Math.min(count - 1, 5) * 4;
    }
  });

  const riskScore = Math.min(100, rawScore);
  let riskLevel: ScanResult['riskLevel'] = 'LOW';
  if (riskScore >= 75) riskLevel = 'CRITICAL';
  else if (riskScore >= 45) riskLevel = 'HIGH';
  else if (riskScore >= 20) riskLevel = 'MEDIUM';

  return { riskScore, riskLevel };
}

/**
 * Scans raw input text locally in memory and returns all validated PII matches,
 * category counts, rejected Luhn card candidates, and computed risk score.
 */
export function scanTextForPii(text: string): ScanResult {
  const candidates: CandidateMatch[] = [];
  let rejectedCreditCardCandidates = 0;
  const rejectedCandidates: RejectedCardCandidate[] = [];

  // 1. Credit cards first (with Luhn validation)
  collectMatches(
    text,
    CREDIT_CARD_REGEX,
    'CREDIT_CARD',
    candidates,
    isValidLuhn,
    (candidateValue) => {
      rejectedCreditCardCandidates += 1;
      const inspection = inspectLuhn(candidateValue);
      rejectedCandidates.push({
        value: candidateValue,
        reason: inspection.reason,
        checksumSum: inspection.sum,
        remainder: inspection.remainder,
      });
    }
  );

  // 2. Email
  collectMatches(text, EMAIL_REGEX, 'EMAIL', candidates);

  // 3. PAN
  collectMatches(text, PAN_REGEX, 'PAN', candidates);

  // 4. Aadhaar
  collectMatches(text, AADHAAR_REGEX, 'AADHAAR', candidates);

  // 5. Indian Phone
  collectMatches(text, INDIAN_PHONE_REGEX, 'PHONE', candidates);

  // 6. IPv4
  collectMatches(text, IPV4_REGEX, 'IP', candidates);

  const matches = resolveOverlaps(candidates);
  const counts = createEmptyCounts();

  for (const m of matches) {
    counts[m.category] += 1;
  }

  const totalDetections = matches.length;
  const { riskScore, riskLevel } = calculateRiskProfile(counts);

  return {
    originalText: text,
    matches,
    counts,
    totalDetections,
    rejectedCreditCardCandidates,
    rejectedCandidates,
    riskScore,
    riskLevel,
    scannedAt: new Date().toISOString(),
  };
}
