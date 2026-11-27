import { createEmptyCounts } from './constants';
import { calculateRiskProfile, scanTextForPii } from './piiDetector';
import { applyRedaction, PseudonymRegistry } from './redactor';
import type {
  CsvDocument,
  PiiCategory,
  RedactedOutput,
  RedactionMode,
  RedactionSegment,
  ScanResult,
} from '../types/pii';

/**
 * RFC-4180 compliant CSV parser that preserves headers, rows, quoted commas,
 * escaped quotes (""), and multi-line quoted cells.
 */
export function parseCsv(input: string): CsvDocument {
  const normalized = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];

    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  // Push trailing field/row unless input ended cleanly on newline with empty trailing cell
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  if (rows.length === 0) {
    return { headers: [], rows: [], hasHeader: false };
  }

  const [headers, ...dataRows] = rows;
  return {
    headers,
    rows: dataRows,
    hasHeader: true,
  };
}

/**
 * Escapes and quotes a single CSV cell if it contains commas, quotes, or newlines.
 */
export function serializeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function serializeCsv(doc: CsvDocument): string {
  const lines: string[] = [];
  if (doc.hasHeader) {
    lines.push(doc.headers.map(serializeCsvCell).join(','));
  }
  for (const row of doc.rows) {
    lines.push(row.map(serializeCsvCell).join(','));
  }
  return lines.join('\n');
}

export interface CsvSanitizationResult {
  document: CsvDocument;
  sanitizedDocument: CsvDocument;
  scanResult: ScanResult;
  redactedOutput: RedactedOutput;
}

/**
 * Scans and sanitizes every cell in a CSV document while preserving headers,
 * column alignment, quoted commas, and consistent pseudonyms across the entire table.
 */
export function processCsvDocument(
  rawCsvText: string,
  mode: RedactionMode
): CsvSanitizationResult {
  const document = parseCsv(rawCsvText);
  const counts = createEmptyCounts();
  let rejectedCreditCardCandidates = 0;
  const rejectedCandidates: ScanResult['rejectedCandidates'] = [];

  // Build cell-by-cell scan & redaction using a single shared PseudonymRegistry
  const registry = new PseudonymRegistry();
  const sanitizedRows: string[][] = [];
  const allMatches: ScanResult['matches'] = [];
  const rowSegments: RedactionSegment[] = [];

  // Keep headers untouched as structural schema metadata, push header line to visual segments
  if (document.hasHeader) {
    const headerLine = document.headers.map(serializeCsvCell).join(',');
    rowSegments.push({ text: headerLine, isRedacted: false });
    if (document.rows.length > 0) {
      rowSegments.push({ text: '\n', isRedacted: false });
    }
  }

  // Also scan raw text to get accurate offsets for original text highlighting
  const rawScan = scanTextForPii(rawCsvText);

  document.rows.forEach((row, rIdx) => {
    const sanitizedRow: string[] = [];

    row.forEach((cell, cIdx) => {
      const cellScan = scanTextForPii(cell);
      rejectedCreditCardCandidates += cellScan.rejectedCreditCardCandidates;
      rejectedCandidates.push(...cellScan.rejectedCandidates);
      (Object.keys(cellScan.counts) as PiiCategory[]).forEach((cat) => {
        counts[cat] += cellScan.counts[cat];
      });
      allMatches.push(...cellScan.matches);

      const cellRedacted = applyRedaction(cell, cellScan.matches, mode, registry);
      sanitizedRow.push(cellRedacted.sanitizedText);

      // Build visual CSV segment preserving quoting around redacted tokens
      const needsQuotes = /[",\n\r]/.test(cellRedacted.sanitizedText);
      if (needsQuotes) rowSegments.push({ text: '"', isRedacted: false });

      for (const seg of cellRedacted.segments) {
        if (needsQuotes && seg.text.includes('"')) {
          rowSegments.push({ ...seg, text: seg.text.replace(/"/g, '""') });
        } else {
          rowSegments.push(seg);
        }
      }

      if (needsQuotes) rowSegments.push({ text: '"', isRedacted: false });
      if (cIdx < row.length - 1) rowSegments.push({ text: ',', isRedacted: false });
    });

    sanitizedRows.push(sanitizedRow);
    if (rIdx < document.rows.length - 1) {
      rowSegments.push({ text: '\n', isRedacted: false });
    }
  });

  const sanitizedDocument: CsvDocument = {
    headers: [...document.headers],
    rows: sanitizedRows,
    hasHeader: document.hasHeader,
  };

  const sanitizedText = serializeCsv(sanitizedDocument);
  const totalDetections = (Object.values(counts) as number[]).reduce((a, b) => a + b, 0);
  const { riskScore, riskLevel } = calculateRiskProfile(counts);

  return {
    document,
    sanitizedDocument,
    scanResult: {
      originalText: rawCsvText,
      matches: rawScan.matches,
      counts,
      totalDetections,
      rejectedCreditCardCandidates,
      rejectedCandidates,
      riskScore,
      riskLevel,
      scannedAt: new Date().toISOString(),
    },
    redactedOutput: {
      sanitizedText,
      redactionCount: totalDetections,
      segments: rowSegments,
      pseudonymMapSummary: mode === 'pseudonym' ? registry.getSummary() : [],
    },
  };
}
