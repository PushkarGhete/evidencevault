import AuditLog from '../models/AuditLog.js';
import Evidence from '../models/Evidence.js';
import { verifyAuditChain } from './auditService.js';
import { assertCaseAccess } from './caseService.js';

const USER_SUMMARY_FIELDS = 'name email role';

function toPublicLog(doc) {
  return {
    id: doc._id,
    user: doc.userId ? { id: doc.userId._id, name: doc.userId.name, email: doc.userId.email, role: doc.userId.role } : null,
    action: doc.action,
    resourceType: doc.resourceType ?? null,
    resourceId: doc.resourceId ?? null,
    timestamp: doc.timestamp,
    ipAddress: doc.ipAddress ?? null,
    userAgent: doc.userAgent ?? null,
    metadata: doc.metadata ?? null,
    result: doc.result,
    currentHash: doc.currentHash,
    previousHash: doc.previousHash,
  };
}

/**
 * System-wide audit log listing. Gated at the route level by AUDIT_VIEW,
 * which (per DEFAULT_ROLE_PERMISSIONS) only Super Admin/Org Admin/Auditor
 * hold by default — so unlike case/evidence listing, no additional
 * per-record scoping is applied here; those roles are platform oversight
 * roles by design.
 */
export async function listAuditLogs({ page, limit, userId, action, resourceType, result, dateFrom, dateTo }) {
  const filter = {};
  if (userId) filter.userId = userId;
  if (action) filter.action = action;
  if (resourceType) filter.resourceType = resourceType;
  if (result) filter.result = result;
  if (dateFrom || dateTo) {
    filter.timestamp = {};
    if (dateFrom) filter.timestamp.$gte = dateFrom;
    if (dateTo) filter.timestamp.$lte = dateTo;
  }

  const skip = (page - 1) * limit;
  const [logs, total] = await Promise.all([
    AuditLog.find(filter).populate('userId', USER_SUMMARY_FIELDS).sort({ timestamp: -1 }).skip(skip).limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  return {
    items: logs.map(toPublicLog),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

/**
 * Audit trail scoped to a single case: entries directly on the Case, plus
 * entries on every Evidence item that belongs to it. Gated by ordinary case
 * access (not AUDIT_VIEW) — case participants can see the history of their
 * own case as an extension of the custody/timeline tabs, without being
 * granted the broader platform-wide audit permission.
 */
export async function getCaseAuditLogs(actor, caseId, { page, limit }) {
  await assertCaseAccess(actor, caseId);

  const evidenceIds = await Evidence.find({ caseId }).select('_id');
  const resourceIds = [caseId, ...evidenceIds.map((e) => String(e._id))];

  const filter = { resourceId: { $in: resourceIds }, resourceType: { $in: ['Case', 'Evidence'] } };

  const skip = (page - 1) * limit;
  const [logs, total] = await Promise.all([
    AuditLog.find(filter).populate('userId', USER_SUMMARY_FIELDS).sort({ timestamp: -1 }).skip(skip).limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  return {
    items: logs.map(toPublicLog),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getChainIntegrity() {
  return verifyAuditChain();
}
