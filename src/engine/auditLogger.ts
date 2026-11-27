import type { AuditActionType, AuditLogEntry } from '../types/pii';

let auditCounter = 0;

/**
 * Creates a privacy-safe audit log entry containing ONLY metadata and counts.
 * Never accepts or records raw sensitive PII strings or original document content.
 */
export function createAuditEntry(
  action: AuditActionType,
  summary: string,
  details: AuditLogEntry['details'] = {}
): AuditLogEntry {
  auditCounter += 1;
  return {
    id: `audit-${Date.now()}-${auditCounter}`,
    timestamp: new Date().toISOString(),
    action,
    summary,
    details: {
      ...details,
      counts: details.counts ? { ...details.counts } : undefined,
    },
  };
}
