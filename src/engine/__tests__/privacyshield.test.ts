import { describe, expect, it, vi } from 'vitest';
import {
  analyzeAndSanitize,
  downloadSanitizedFile,
  inspectLuhn,
  isValidLuhn,
  parseCsv,
  processCsvDocument,
  SAMPLE_CSV_TEXT,
  SAMPLE_INCIDENT_TEXT,
  scanTextForPii,
  serializeCsv,
} from '../index';
import { createAuditEntry } from '../auditLogger';

describe('PRIVACYSHIELD — Luhn Credit Card Validation', () => {
  it('accepts valid Luhn card numbers and rejects invalid candidates', () => {
    expect(isValidLuhn('4532-1111-2222-3336')).toBe(true);
    expect(isValidLuhn('5425 2334 3010 9903')).toBe(true);
    expect(isValidLuhn('4532111122223336')).toBe(true);

    // Invalid checksum
    expect(isValidLuhn('4532-1111-2222-3339')).toBe(false);
    // All-same digits rejected
    expect(isValidLuhn('0000000000000000')).toBe(false);
    expect(isValidLuhn('1111-1111-1111-1111')).toBe(false);
    // Too short
    expect(isValidLuhn('453211112222')).toBe(false);
  });

  it('excludes invalid Luhn numbers from CREDIT_CARD detections and tracks rejection count', () => {
    const text = 'Valid: 4532-1111-2222-3336 | Invalid: 4532-1111-2222-3339';
    const result = scanTextForPii(text);

    expect(result.counts.CREDIT_CARD).toBe(1);
    expect(result.matches[0].value).toBe('4532-1111-2222-3336');
    expect(result.rejectedCreditCardCandidates).toBe(1);
    expect(result.rejectedCandidates).toHaveLength(1);
    expect(result.rejectedCandidates[0].value).toBe('4532-1111-2222-3339');
    expect(result.rejectedCandidates[0].remainder).toBe(3);

    const validDetail = inspectLuhn('4532-1111-2222-3336');
    expect(validDetail.valid).toBe(true);
    expect(validDetail.remainder).toBe(0);
  });
});

describe('PRIVACYSHIELD — Six PII Category Detectors', () => {
  it('detects Email, Indian Phone, IPv4, PAN, Aadhaar formats, and Credit Cards accurately', () => {
    const payload = [
      'Email: r.sharma@gmail.com',
      'Phone1: +91 98765 43210',
      'Phone2: 09123456789',
      'Phone3: 9811122233',
      'IP: 192.168.1.45 and 10.0.0.1 (not 999.999.1.1)',
      'PAN: ABCDE1234F',
      'Aadhaar Spaced: 4567 8912 3456',
      'Aadhaar Hyphen: 7890-1234-5678',
      'Aadhaar Compact: 234567890123',
      'Card: 4532-1111-2222-3336',
    ].join('\n');

    const result = scanTextForPii(payload);
    expect(result.counts.EMAIL).toBe(1);
    expect(result.counts.PHONE).toBe(3);
    expect(result.counts.IP).toBe(2);
    expect(result.counts.PAN).toBe(1);
    expect(result.counts.AADHAAR).toBe(3);
    expect(result.counts.CREDIT_CARD).toBe(1);
    expect(result.totalDetections).toBe(11);
    expect(result.originalText).toBe(payload);
  });
});

describe('PRIVACYSHIELD — Three Redaction Modes & Repeated Pseudonyms', () => {
  const sample =
    'Contact: rohan@gmail.com, +91 98765 43210, PAN ABCDE1234F, Card 4532-1111-2222-3336, IP 192.168.14.220, Aadhaar 4567 8912 3456';

  it('applies FULL MASK mode correctly without mutating original text', () => {
    const snapshot = sample.slice();
    const { redactedOutput } = analyzeAndSanitize(sample, 'txt', 'full');

    expect(sample).toBe(snapshot);
    expect(redactedOutput.redactionCount).toBe(6);
    expect(redactedOutput.sanitizedText).toBe(
      'Contact: [REDACTED], [REDACTED], PAN [REDACTED], Card [REDACTED], IP [REDACTED], Aadhaar [REDACTED]'
    );
  });

  it('applies PARTIAL MASK mode matching required masking patterns', () => {
    const { redactedOutput } = analyzeAndSanitize(sample, 'txt', 'partial');

    expect(redactedOutput.sanitizedText).toContain('r***@gmail.com');
    expect(redactedOutput.sanitizedText).toContain('XXXXXX3210');
    expect(redactedOutput.sanitizedText).toContain('XXXXX1234F');
    expect(redactedOutput.sanitizedText).toContain('XXXX-XXXX-XXXX-3336');
    expect(redactedOutput.sanitizedText).toContain('XXXX-XXXX-3456');
    expect(redactedOutput.sanitizedText).toContain('XXX.XXX.XXX.220');
  });

  it('applies PSEUDONYMIZATION mode and assigns identical placeholders to repeated values', () => {
    const repeatedText = [
      'User1: rohan@gmail.com | +91 98765 43210 | ABCDE1234F',
      'User2: priya@finsecure.in | 9123456789 | PQRSX9876K',
      'Repeat1: rohan@gmail.com | 9876543210 | ABCDE1234F',
    ].join('\n');

    const { redactedOutput } = analyzeAndSanitize(repeatedText, 'txt', 'pseudonym');
    const lines = redactedOutput.sanitizedText.split('\n');

    expect(lines[0]).toBe('User1: EMAIL_01 | PHONE_01 | PAN_01');
    expect(lines[1]).toBe('User2: EMAIL_02 | PHONE_02 | PAN_02');
    expect(lines[2]).toBe('Repeat1: EMAIL_01 | PHONE_01 | PAN_01');
  });

  it('handles full built-in incident sample accurately', () => {
    const { scanResult } = analyzeAndSanitize(SAMPLE_INCIDENT_TEXT, 'txt', 'pseudonym');
    expect(scanResult.counts.EMAIL).toBe(3);
    expect(scanResult.counts.PHONE).toBe(3);
    expect(scanResult.counts.IP).toBe(3);
    expect(scanResult.counts.PAN).toBe(3);
    expect(scanResult.counts.AADHAAR).toBe(3);
    expect(scanResult.counts.CREDIT_CARD).toBe(3);
    expect(scanResult.rejectedCreditCardCandidates).toBe(1);
  });
});

describe('PRIVACYSHIELD — CSV Parsing, Quoted Commas & Exports', () => {
  it('preserves headers, rows, quoted commas, and escaped quotes during CSV parsing & sanitization', () => {
    const csvWithQuotes = [
      'id,name,email,notes',
      '1,"Verma, Ananya",ananya@corp.in,"Says ""hello, world"", call 9811122233"',
      '2,"Deshmukh, Rohan",ananya@corp.in,"Repeat email, PAN ABCDE1234F"',
    ].join('\n');

    const parsed = parseCsv(csvWithQuotes);
    expect(parsed.headers).toEqual(['id', 'name', 'email', 'notes']);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0][1]).toBe('Verma, Ananya');
    expect(parsed.rows[0][3]).toBe('Says "hello, world", call 9811122233');

    const processed = processCsvDocument(csvWithQuotes, 'pseudonym');
    expect(processed.sanitizedDocument.headers).toEqual(['id', 'name', 'email', 'notes']);
    expect(processed.sanitizedDocument.rows[0][2]).toBe('EMAIL_01');
    expect(processed.sanitizedDocument.rows[1][2]).toBe('EMAIL_01');
    expect(processed.sanitizedDocument.rows[0][3]).toContain('PHONE_01');
    expect(processed.sanitizedDocument.rows[1][3]).toContain('PAN_01');

    // Re-parse serialized output to verify quoted commas and row structure remain valid CSV
    const reparsed = parseCsv(processed.redactedOutput.sanitizedText);
    expect(reparsed.headers).toEqual(['id', 'name', 'email', 'notes']);
    expect(reparsed.rows).toHaveLength(2);
    expect(reparsed.rows[0][1]).toBe('Verma, Ananya');
    expect(serializeCsv(processed.sanitizedDocument)).toBe(
      processed.redactedOutput.sanitizedText
    );
  });

  it('processes SAMPLE_CSV_TEXT cleanly and preserves all 3 rows', () => {
    const result = processCsvDocument(SAMPLE_CSV_TEXT, 'partial');
    const reparsed = parseCsv(result.redactedOutput.sanitizedText);

    expect(reparsed.headers).toHaveLength(9);
    expect(reparsed.rows).toHaveLength(3);
    expect(reparsed.rows[0][2]).toBe('r***@gmail.com');
    expect(reparsed.rows[1][1]).toBe('Ananya Verma, Sr.');
    expect(result.scanResult.rejectedCreditCardCandidates).toBe(1);
  });

  it('creates TXT and CSV Blob downloads without storing raw PII in audit logs', () => {
    const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.fn();
    const appendChildSpy = vi.fn();
    const removeChildSpy = vi.fn();

    vi.stubGlobal('document', {
      createElement: () => ({
        href: '',
        download: '',
        click: clickSpy,
      }),
      body: {
        appendChild: appendChildSpy,
        removeChild: removeChildSpy,
      },
    });

    const txtName = downloadSanitizedFile('hello [REDACTED]', 'txt', 'input.txt');
    const csvName = downloadSanitizedFile('h1,h2\n1,[REDACTED]', 'csv', 'export.csv');

    expect(txtName).toBe('input-sanitized.txt');
    expect(csvName).toBe('export-sanitized.csv');
    expect(createObjectURLSpy).toHaveBeenCalledTimes(2);
    expect(appendChildSpy).toHaveBeenCalledTimes(2);
    expect(clickSpy).toHaveBeenCalledTimes(2);
    expect(removeChildSpy).toHaveBeenCalledTimes(2);
    expect(revokeObjectURLSpy).toHaveBeenCalledTimes(2);

    const entry = createAuditEntry('SCAN_COMPLETED', 'Scanned 1 email', {
      totalDetections: 1,
    });
    expect(JSON.stringify(entry)).not.toContain('rohan@gmail.com');

    vi.unstubAllGlobals();
    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
  });
});
