import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import Report from '../models/Report.js';
import Case from '../models/Case.js';
import Evidence from '../models/Evidence.js';
import CustodyEvent from '../models/CustodyEvent.js';
import Verification from '../models/Verification.js';
import AuditLog from '../models/AuditLog.js';
import SecurityEvent from '../models/SecurityEvent.js';
import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';
import { assertCaseAccess } from './caseService.js';
import { recordAuditEvent } from './auditService.js';
import { notifyUsers } from './notificationService.js';
import { renderReportPdf } from './reportPdfService.js';
import { renderReportCsv } from './reportCsvService.js';
import { generateReportId, generateEventId } from '../utils/idGenerator.js';
import { REPORT_FORMAT, CUSTODY_ACTION, AUDIT_ACTION, AUDIT_RESULT, NOTIFICATION_TYPE } from '../utils/constants.js';

const USER_SUMMARY_FIELDS = 'name email role';
const REPORTS_ROOT = path.resolve(env.reportsPath);

function userSummary(u) {
  return u ? { id: u._id, name: u.name, email: u.email, role: u.role } : null;
}

// --- Local report-file storage (unencrypted — reports are derived documents
// for authorized case participants, not raw evidence). Mirrors the
// UUID-named, provider-agnostic pattern from storageService.js. ---
async function saveReportFile(buffer, extension) {
  const now = new Date();
  const subdir = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  const filename = `${crypto.randomUUID()}.${extension}`;
  const relativeKey = `${subdir}/${filename}`;
  const absolutePath = path.resolve(REPORTS_ROOT, relativeKey);
  if (!absolutePath.startsWith(REPORTS_ROOT)) throw new Error('Resolved report path escapes the reports root');
  await fs.promises.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.promises.writeFile(absolutePath, buffer, { mode: 0o600 });
  return relativeKey;
}

async function readReportFile(relativeKey) {
  const absolutePath = path.resolve(REPORTS_ROOT, relativeKey);
  if (!absolutePath.startsWith(REPORTS_ROOT)) throw new Error('Resolved report path escapes the reports root');
  return fs.promises.readFile(absolutePath);
}

const FORMAT_META = {
  [REPORT_FORMAT.PDF]: { extension: 'pdf', mimeType: 'application/pdf' },
  [REPORT_FORMAT.CSV]: { extension: 'csv', mimeType: 'text/csv' },
  [REPORT_FORMAT.JSON]: { extension: 'json', mimeType: 'application/json' },
};

/**
 * Gathers everything a spec-compliant investigation report must contain:
 * case info, assigned investigators, evidence inventory (with SHA-256
 * fingerprints), chain-of-custody history, verification history, audit
 * history, and security events — as one structured, JSON-serializable
 * snapshot that all three export formats render from identically.
 */
export async function buildReportSnapshot(caseId) {
  const caseDoc = await Case.findById(caseId)
    .populate('createdBy', USER_SUMMARY_FIELDS)
    .populate('assignedInvestigators', USER_SUMMARY_FIELDS)
    .populate('closedBy', USER_SUMMARY_FIELDS);
  if (!caseDoc) throw ApiError.notFound('Case not found');

  const evidenceDocs = await Evidence.find({ caseId })
    .populate('uploadedBy', USER_SUMMARY_FIELDS)
    .populate('currentCustodian', USER_SUMMARY_FIELDS)
    .sort({ createdAt: 1 });
  const evidenceIds = evidenceDocs.map((e) => e._id);
  const evidenceIdStrings = evidenceIds.map(String);

  const [custodyEvents, verifications, auditLogs, securityEvents] = await Promise.all([
    CustodyEvent.find({ caseId })
      .sort({ timestamp: 1 })
      .populate('fromUser', USER_SUMMARY_FIELDS)
      .populate('toUser', USER_SUMMARY_FIELDS)
      .populate('performedBy', USER_SUMMARY_FIELDS)
      .populate('evidenceId', 'evidenceId'),
    Verification.find({ evidenceId: { $in: evidenceIds } })
      .sort({ verifiedAt: 1 })
      .populate('verifiedBy', USER_SUMMARY_FIELDS)
      .populate('evidenceId', 'evidenceId'),
    AuditLog.find({
      $or: [
        { resourceType: 'Case', resourceId: String(caseId) },
        { resourceType: 'Evidence', resourceId: { $in: evidenceIdStrings } },
      ],
    })
      .sort({ timestamp: 1 })
      .populate('userId', USER_SUMMARY_FIELDS),
    SecurityEvent.find({ relatedResourceType: 'Evidence', relatedResourceId: { $in: evidenceIds } }).sort({ createdAt: 1 }),
  ]);

  return {
    case: {
      id: caseDoc._id,
      caseId: caseDoc.caseId,
      title: caseDoc.title,
      description: caseDoc.description ?? '',
      caseType: caseDoc.caseType,
      status: caseDoc.status,
      priority: caseDoc.priority,
      createdBy: userSummary(caseDoc.createdBy),
      createdAt: caseDoc.createdAt,
      closedAt: caseDoc.closedAt ?? null,
      closedBy: userSummary(caseDoc.closedBy),
    },
    investigators: caseDoc.assignedInvestigators.map(userSummary),
    evidence: evidenceDocs.map((e) => ({
      id: e._id,
      evidenceId: e.evidenceId,
      originalFileName: e.originalFileName,
      fileType: e.fileType,
      mimeType: e.mimeType,
      fileSize: e.fileSize,
      sha256Hash: e.sha256Hash,
      status: e.status,
      uploadedBy: userSummary(e.uploadedBy),
      currentCustodian: userSummary(e.currentCustodian),
      metadata: e.metadata ?? {},
      lastVerifiedAt: e.lastVerifiedAt ?? null,
      lastVerificationStatus: e.lastVerificationStatus ?? null,
      createdAt: e.createdAt,
    })),
    custodyHistory: custodyEvents.map((c) => ({
      eventId: c.eventId,
      evidenceId: c.evidenceId?.evidenceId ?? null,
      action: c.action,
      fromUser: userSummary(c.fromUser),
      toUser: userSummary(c.toUser),
      performedBy: userSummary(c.performedBy),
      reason: c.reason ?? null,
      timestamp: c.timestamp,
    })),
    verificationHistory: verifications.map((v) => ({
      evidenceId: v.evidenceId?.evidenceId ?? null,
      originalHash: v.originalHash,
      calculatedHash: v.calculatedHash,
      verificationStatus: v.verificationStatus,
      verifiedBy: userSummary(v.verifiedBy),
      verifiedAt: v.verifiedAt,
      notes: v.notes ?? null,
    })),
    auditHistory: auditLogs.map((a) => ({
      action: a.action,
      resourceType: a.resourceType ?? null,
      resourceId: a.resourceId ?? null,
      user: userSummary(a.userId),
      result: a.result,
      timestamp: a.timestamp,
    })),
    securityEvents: securityEvents.map((s) => ({
      eventType: s.eventType,
      severity: s.severity,
      description: s.description,
      resolved: s.resolved,
      createdAt: s.createdAt,
    })),
  };
}

function toPublicReport(doc) {
  return {
    id: doc._id,
    reportId: doc.reportId,
    caseId: doc.caseId,
    title: doc.title,
    format: doc.format,
    generatedBy: doc.generatedBy ? userSummary(doc.generatedBy) : null,
    generatedAt: doc.generatedAt,
  };
}

export async function generateReport(actor, caseId, { format, title }, context) {
  const caseAccess = await assertCaseAccess(actor, caseId);
  const snapshot = await buildReportSnapshot(caseId);

  const reportId = await generateReportId();
  const reportTitle = title?.trim() || `Investigation Report — ${snapshot.case.caseId}`;
  const fullSnapshot = {
    reportId,
    title: reportTitle,
    generatedAt: new Date(),
    generatedBy: userSummary(actor),
    ...snapshot,
  };

  const { extension } = FORMAT_META[format];
  let fileBuffer;
  if (format === REPORT_FORMAT.PDF) {
    fileBuffer = await renderReportPdf(fullSnapshot);
  } else if (format === REPORT_FORMAT.CSV) {
    fileBuffer = Buffer.from(renderReportCsv(fullSnapshot), 'utf8');
  } else {
    fileBuffer = Buffer.from(JSON.stringify(fullSnapshot, null, 2), 'utf8');
  }

  const filePath = await saveReportFile(fileBuffer, extension);

  const reportDoc = await Report.create({
    reportId,
    caseId,
    title: reportTitle,
    format,
    generatedBy: actor._id,
    filePath,
    contentSnapshot: fullSnapshot,
  });

  // Mark every evidence item in the case as "included in report" in its
  // own chain-of-custody history — matches the evidence lifecycle
  // (…Verified → Included in Report → Archived) from the spec.
  const evidenceIds = snapshot.evidence.map((e) => e.id);
  if (evidenceIds.length > 0) {
    await CustodyEvent.insertMany(
      await Promise.all(
        evidenceIds.map(async (evidenceId, i) => ({
          eventId: await generateEventId(),
          evidenceId,
          caseId,
          action: CUSTODY_ACTION.REPORTED,
          performedBy: actor._id,
          reason: `Included in report ${reportId}`,
          evidenceHash: snapshot.evidence[i].sha256Hash,
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        }))
      )
    );
  }

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.REPORT_GENERATED,
    resourceType: 'Case',
    resourceId: caseId,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { reportId, format, caseId: snapshot.case.caseId },
    result: AUDIT_RESULT.SUCCESS,
  });

  const interestedParties = [...(caseAccess.assignedInvestigators ?? []), caseAccess.createdBy].filter(
    (id) => String(id) !== String(actor._id)
  );
  await notifyUsers(interestedParties, {
    type: NOTIFICATION_TYPE.REPORT_GENERATED,
    title: 'Report generated',
    message: `${reportTitle} (${format}) was generated for case ${snapshot.case.caseId} by ${actor.email}.`,
    relatedResourceType: 'Case',
    relatedResourceId: caseId,
  });

  return toPublicReport(await Report.findById(reportDoc._id).populate('generatedBy', USER_SUMMARY_FIELDS));
}

export async function listReports(actor, caseId) {
  await assertCaseAccess(actor, caseId);
  const reports = await Report.find({ caseId }).sort({ generatedAt: -1 }).populate('generatedBy', USER_SUMMARY_FIELDS);
  return reports.map(toPublicReport);
}

export async function downloadReport(actor, reportId) {
  const report = await Report.findById(reportId).select('+filePath');
  if (!report) throw ApiError.notFound('Report not found');
  await assertCaseAccess(actor, report.caseId);

  const buffer = await readReportFile(report.filePath);
  const { extension, mimeType } = FORMAT_META[report.format];
  const filename = `${report.reportId}.${extension}`;

  return { buffer, filename, mimeType };
}
