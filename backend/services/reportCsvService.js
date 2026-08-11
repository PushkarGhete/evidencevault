import { buildCsvSection, joinCsvSections } from '../utils/csvBuilder.js';

/**
 * Renders the same report snapshot as PDF/JSON into a single combined CSV
 * file, one section per table (case info is a single-row table; the rest
 * are natural tabular exports). Sections are separated by a blank line and
 * a "# Title" comment row, which every spreadsheet tool opens cleanly.
 */
export function renderReportCsv(snapshot) {
  const sections = [];

  sections.push(
    buildCsvSection(
      'Case Information',
      ['Case ID', 'Title', 'Type', 'Status', 'Priority', 'Created By', 'Created At', 'Closed At'],
      [
        [
          snapshot.case.caseId,
          snapshot.case.title,
          snapshot.case.caseType,
          snapshot.case.status,
          snapshot.case.priority,
          snapshot.case.createdBy ? `${snapshot.case.createdBy.name} <${snapshot.case.createdBy.email}>` : '',
          new Date(snapshot.case.createdAt).toISOString(),
          snapshot.case.closedAt ? new Date(snapshot.case.closedAt).toISOString() : '',
        ],
      ]
    )
  );

  sections.push(
    buildCsvSection(
      'Assigned Investigators',
      ['Name', 'Email', 'Role'],
      snapshot.investigators.map((i) => [i.name, i.email, i.role])
    )
  );

  sections.push(
    buildCsvSection(
      'Evidence Inventory',
      ['Evidence ID', 'Original Filename', 'File Type', 'Status', 'SHA-256', 'Uploaded By', 'Current Custodian', 'Uploaded At', 'Last Verification Status', 'Last Verified At'],
      snapshot.evidence.map((e) => [
        e.evidenceId,
        e.originalFileName,
        e.fileType,
        e.status,
        e.sha256Hash,
        e.uploadedBy?.name ?? '',
        e.currentCustodian?.name ?? '',
        new Date(e.createdAt).toISOString(),
        e.lastVerificationStatus ?? '',
        e.lastVerifiedAt ? new Date(e.lastVerifiedAt).toISOString() : '',
      ])
    )
  );

  sections.push(
    buildCsvSection(
      'Chain of Custody History',
      ['Event ID', 'Evidence ID', 'Action', 'From User', 'To User', 'Performed By', 'Reason', 'Timestamp'],
      snapshot.custodyHistory.map((c) => [
        c.eventId,
        c.evidenceId ?? '',
        c.action,
        c.fromUser?.name ?? '',
        c.toUser?.name ?? '',
        c.performedBy?.name ?? '',
        c.reason ?? '',
        new Date(c.timestamp).toISOString(),
      ])
    )
  );

  sections.push(
    buildCsvSection(
      'Verification History',
      ['Evidence ID', 'Verification Status', 'Original Hash', 'Calculated Hash', 'Verified By', 'Verified At', 'Notes'],
      snapshot.verificationHistory.map((v) => [
        v.evidenceId ?? '',
        v.verificationStatus,
        v.originalHash,
        v.calculatedHash,
        v.verifiedBy?.name ?? '',
        new Date(v.verifiedAt).toISOString(),
        v.notes ?? '',
      ])
    )
  );

  sections.push(
    buildCsvSection(
      'Audit History',
      ['Action', 'Resource Type', 'Resource ID', 'User', 'Result', 'Timestamp'],
      snapshot.auditHistory.map((a) => [a.action, a.resourceType ?? '', a.resourceId ?? '', a.user?.name ?? 'System', a.result, new Date(a.timestamp).toISOString()])
    )
  );

  sections.push(
    buildCsvSection(
      'Security Events',
      ['Event Type', 'Severity', 'Description', 'Resolved', 'Created At'],
      snapshot.securityEvents.map((s) => [s.eventType, s.severity, s.description, s.resolved ? 'Yes' : 'No', new Date(s.createdAt).toISOString()])
    )
  );

  return joinCsvSections(sections);
}
