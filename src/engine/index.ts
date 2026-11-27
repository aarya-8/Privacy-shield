import { processCsvDocument } from './csvParser';
import { scanTextForPii } from './piiDetector';
import { applyRedaction } from './redactor';
import type { FileFormat, RedactedOutput, RedactionMode, ScanResult } from '../types/pii';

export * from './constants';
export * from './piiDetector';
export * from './redactor';
export * from './csvParser';

export interface UnifiedAnalysisResult {
  format: FileFormat;
  scanResult: ScanResult;
  redactedOutput: RedactedOutput;
}

/**
 * Runs complete local PII detection and redaction for either TXT or CSV payloads.
 * Original text is never mutated.
 */
export function analyzeAndSanitize(
  rawText: string,
  format: FileFormat,
  mode: RedactionMode
): UnifiedAnalysisResult {
  if (format === 'csv') {
    const csvResult = processCsvDocument(rawText, mode);
    return {
      format: 'csv',
      scanResult: csvResult.scanResult,
      redactedOutput: csvResult.redactedOutput,
    };
  }

  const scanResult = scanTextForPii(rawText);
  const redactedOutput = applyRedaction(rawText, scanResult.matches, mode);
  return {
    format: 'txt',
    scanResult,
    redactedOutput,
  };
}

/**
 * Triggers a pure client-side file download via the browser Blob & URL APIs.
 */
export function downloadSanitizedFile(
  content: string,
  format: FileFormat,
  sourceFileName?: string | null
): string {
  const mimeType = format === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';
  const baseName = sourceFileName
    ? sourceFileName.replace(/\.(txt|csv)$/i, '')
    : 'privacyshield-export';
  const downloadName = `${baseName}-sanitized.${format}`;

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = downloadName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return downloadName;
}
