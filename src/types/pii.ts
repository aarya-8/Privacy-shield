export type PiiCategory =
  | 'EMAIL'
  | 'PHONE'
  | 'IP'
  | 'PAN'
  | 'AADHAAR'
  | 'CREDIT_CARD';

export type RedactionMode = 'full' | 'partial' | 'pseudonym';

export type FileFormat = 'txt' | 'csv';

export interface PiiMatch {
  id: string;
  category: PiiCategory;
  value: string;
  start: number;
  end: number;
  normalizedKey: string;
}

export interface RejectedCardCandidate {
  value: string;
  reason: string;
  checksumSum: number | null;
  remainder: number | null;
}

export interface LuhnInspection {
  digits: string;
  valid: boolean;
  reason: string;
  sum: number | null;
  remainder: number | null;
}

export type CategoryCounts = Record<PiiCategory, number>;

export interface ScanResult {
  originalText: string;
  matches: PiiMatch[];
  counts: CategoryCounts;
  totalDetections: number;
  rejectedCreditCardCandidates: number;
  rejectedCandidates: RejectedCardCandidate[];
  riskScore: number; // 0 to 100
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  scannedAt: string;
}

export interface RedactionSegment {
  text: string;
  isRedacted: boolean;
  category?: PiiCategory;
  originalLength?: number;
}

export interface RedactedOutput {
  sanitizedText: string;
  redactionCount: number;
  segments: RedactionSegment[];
  pseudonymMapSummary: Array<{ category: PiiCategory; placeholder: string; occurrences: number }>;
}

export interface CsvDocument {
  headers: string[];
  rows: string[][];
  hasHeader: boolean;
}

export type AuditActionType =
  | 'SCAN_COMPLETED'
  | 'MODE_CHANGED'
  | 'FILE_IMPORTED'
  | 'FILE_DOWNLOADED'
  | 'SAMPLE_LOADED'
  | 'DATA_CLEARED';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: AuditActionType;
  summary: string;
  details: {
    mode?: RedactionMode;
    fileName?: string;
    fileFormat?: FileFormat;
    totalDetections?: number;
    redactionCount?: number;
    counts?: CategoryCounts;
    rejectedCreditCards?: number;
  };
}

export interface CategoryMeta {
  id: PiiCategory;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  highlightClass: string;
  barColor: string;
  pseudonymPrefix: string;
  riskWeight: number;
}
