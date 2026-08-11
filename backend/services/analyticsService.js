import Case from '../models/Case.js';
import Evidence from '../models/Evidence.js';
import CustodyEvent from '../models/CustodyEvent.js';
import Verification from '../models/Verification.js';
import SecurityEvent from '../models/SecurityEvent.js';
import User from '../models/User.js';
import { getCaseScopeFilter } from './caseService.js';
import { getEffectivePermissions } from './permissionService.js';
import {
  CASE_STATUS,
  ALL_CASE_STATUSES,
  ALL_CASE_PRIORITIES,
  ALL_EVIDENCE_STATUSES,
  VERIFICATION_STATUS,
  CUSTODY_ACTION,
  USER_STATUS,
  PERMISSIONS,
} from '../utils/constants.js';

const USER_SUMMARY_FIELDS = 'name email role';
const MONTH_FORMAT = '%Y-%m';

/**
 * Every dashboard below is scoped through the exact same case-access filter
 * used by Cases/Evidence/Search (Phase 7's `getCaseScopeFilter`) — an
 * Investigator's dashboard reflects only their own cases; Super Admin/Org
 * Admin/Auditor see platform-wide numbers. No hardcoded numbers anywhere:
 * every figure below is a live MongoDB aggregation.
 */

function defaultRange(dateFrom, dateTo, monthsBack = 6) {
  const to = dateTo ?? new Date();
  const from = dateFrom ?? new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() - (monthsBack - 1), 1));
  return { from, to };
}

function monthKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Every month key between `from` and `to`, inclusive, so trend charts never have gaps. */
function buildMonthKeys(from, to) {
  const keys = [];
  const cursor = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1));
  const end = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), 1));
  while (cursor <= end) {
    keys.push(monthKey(cursor));
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return keys;
}

function fillMonthSeries(from, to, raw, valueKey = 'count') {
  const byMonth = new Map(raw.map((r) => [r._id, r[valueKey] ?? r.count]));
  return buildMonthKeys(from, to).map((month) => ({ month, count: byMonth.get(month) ?? 0 }));
}

async function getAccessibleCaseIds(actor) {
  const cases = await Case.find(getCaseScopeFilter(actor)).select('_id');
  return cases.map((c) => c._id);
}

// ---------------------------------------------------------------------------
// 1. Main Operations Dashboard — "Cases, evidence, alerts, users, recent activity"
// ---------------------------------------------------------------------------
export async function getOperationsDashboard(actor) {
  const permissions = await getEffectivePermissions(actor);
  const caseFilter = getCaseScopeFilter(actor);
  const caseIds = await getAccessibleCaseIds(actor);
  const evidenceFilter = { caseId: { $in: caseIds } };

  const [totalCases, activeCases, closedCases, totalEvidence, pendingVerification, recentEvents] = await Promise.all([
    Case.countDocuments(caseFilter),
    Case.countDocuments({ ...caseFilter, status: { $ne: CASE_STATUS.CLOSED } }),
    Case.countDocuments({ ...caseFilter, status: CASE_STATUS.CLOSED }),
    Evidence.countDocuments(evidenceFilter),
    Evidence.countDocuments({ ...evidenceFilter, lastVerifiedAt: null }),
    CustodyEvent.find({ caseId: { $in: caseIds } })
      .sort({ timestamp: -1 })
      .limit(8)
      .populate('performedBy', USER_SUMMARY_FIELDS)
      .populate('evidenceId', 'evidenceId originalFileName')
      .populate('caseId', 'caseId title'),
  ]);

  // These two are platform-wide (not case-scoped) figures, so they're only
  // included at all for actors who actually hold the relevant permission —
  // an Investigator shouldn't learn the platform's total active-user count
  // or unresolved-security-alert count just by looking at their dashboard.
  let unresolvedSecurityAlerts = null;
  let activeUsers = null;
  if (permissions.includes(PERMISSIONS.AUDIT_VIEW)) {
    unresolvedSecurityAlerts = await SecurityEvent.countDocuments({ resolved: false });
  }
  if (permissions.includes(PERMISSIONS.USER_EDIT)) {
    activeUsers = await User.countDocuments({ status: USER_STATUS.ACTIVE });
  }

  return {
    totalCases,
    activeCases,
    closedCases,
    totalEvidence,
    pendingVerification,
    unresolvedSecurityAlerts,
    activeUsers,
    recentActivity: recentEvents.map((e) => ({
      id: e._id,
      action: e.action,
      timestamp: e.timestamp,
      performedBy: e.performedBy ? { id: e.performedBy._id, name: e.performedBy.name } : null,
      evidence: e.evidenceId ? { evidenceId: e.evidenceId.evidenceId, originalFileName: e.evidenceId.originalFileName } : null,
      case: e.caseId ? { id: e.caseId._id, caseId: e.caseId.caseId, title: e.caseId.title } : null,
    })),
  };
}

// ---------------------------------------------------------------------------
// 2. Investigation Dashboard — "Case status, investigators, evidence and timeline"
// ---------------------------------------------------------------------------
export async function getInvestigationDashboard(actor) {
  const caseFilter = getCaseScopeFilter(actor);

  const [statusRaw, priorityRaw, workloadRaw, recentCases] = await Promise.all([
    Case.aggregate([{ $match: caseFilter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Case.aggregate([{ $match: caseFilter }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Case.aggregate([
      { $match: caseFilter },
      { $unwind: '$assignedInvestigators' },
      { $group: { _id: '$assignedInvestigators', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { _id: 0, userId: '$_id', name: '$user.name', count: 1 } },
    ]),
    Case.find(caseFilter)
      .sort({ updatedAt: -1 })
      .limit(8)
      .populate('assignedInvestigators', 'name')
      .select('caseId title status priority updatedAt evidenceCount'),
  ]);

  return {
    byStatus: ALL_CASE_STATUSES.map((status) => ({ status, count: statusRaw.find((s) => s._id === status)?.count ?? 0 })),
    byPriority: ALL_CASE_PRIORITIES.map((priority) => ({
      priority,
      count: priorityRaw.find((p) => p._id === priority)?.count ?? 0,
    })),
    investigatorWorkload: workloadRaw,
    recentCases: recentCases.map((c) => ({
      id: c._id,
      caseId: c.caseId,
      title: c.title,
      status: c.status,
      priority: c.priority,
      evidenceCount: c.evidenceCount,
      investigators: c.assignedInvestigators.map((u) => u.name),
      updatedAt: c.updatedAt,
    })),
  };
}

// ---------------------------------------------------------------------------
// 3. Evidence Dashboard — "Uploads, pending verification, evidence statistics"
// ---------------------------------------------------------------------------
export async function getEvidenceDashboard(actor, { dateFrom, dateTo }) {
  const { from, to } = defaultRange(dateFrom, dateTo);
  const caseIds = await getAccessibleCaseIds(actor);
  const evidenceFilter = { caseId: { $in: caseIds } };

  const [total, pendingVerification, verified, failed, byTypeRaw, byStatusRaw, uploadTrendRaw, recentUploads] =
    await Promise.all([
      Evidence.countDocuments(evidenceFilter),
      Evidence.countDocuments({ ...evidenceFilter, lastVerifiedAt: null }),
      Evidence.countDocuments({ ...evidenceFilter, lastVerificationStatus: VERIFICATION_STATUS.VERIFIED }),
      Evidence.countDocuments({
        ...evidenceFilter,
        lastVerificationStatus: { $in: [VERIFICATION_STATUS.FAILED, VERIFICATION_STATUS.ERROR] },
      }),
      Evidence.aggregate([{ $match: evidenceFilter }, { $group: { _id: '$fileType', count: { $sum: 1 } } }]),
      Evidence.aggregate([{ $match: evidenceFilter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Evidence.aggregate([
        { $match: { ...evidenceFilter, createdAt: { $gte: from, $lte: to } } },
        { $group: { _id: { $dateToString: { format: MONTH_FORMAT, date: '$createdAt' } }, count: { $sum: 1 } } },
      ]),
      Evidence.find(evidenceFilter)
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('uploadedBy', USER_SUMMARY_FIELDS)
        .populate('caseId', 'caseId title')
        .select('evidenceId originalFileName fileType status createdAt uploadedBy caseId'),
    ]);

  return {
    total,
    pendingVerification,
    verified,
    failed,
    byType: byTypeRaw.map((t) => ({ fileType: t._id, count: t.count })),
    byStatus: ALL_EVIDENCE_STATUSES.map((status) => ({
      status,
      count: byStatusRaw.find((s) => s._id === status)?.count ?? 0,
    })),
    uploadTrend: fillMonthSeries(from, to, uploadTrendRaw),
    recentUploads: recentUploads.map((e) => ({
      id: e._id,
      evidenceId: e.evidenceId,
      originalFileName: e.originalFileName,
      fileType: e.fileType,
      status: e.status,
      createdAt: e.createdAt,
      uploadedBy: e.uploadedBy ? { id: e.uploadedBy._id, name: e.uploadedBy.name } : null,
      case: e.caseId ? { id: e.caseId._id, caseId: e.caseId.caseId, title: e.caseId.title } : null,
    })),
  };
}

// ---------------------------------------------------------------------------
// 4. Analytics Dashboard — "Trends, distributions, KPIs and charts"
//    Case Status / Evidence Upload / Evidence Type Distribution /
//    Verification Trend / Security Event Trend / Custody Transfers
// ---------------------------------------------------------------------------
export async function getAnalyticsDashboard(actor, { dateFrom, dateTo }) {
  const { from, to } = defaultRange(dateFrom, dateTo);
  const permissions = await getEffectivePermissions(actor);
  const caseFilter = getCaseScopeFilter(actor);
  const caseIds = await getAccessibleCaseIds(actor);

  const [caseStatusRaw, evidenceUploadRaw, evidenceTypeRaw, verificationRaw, custodyTransferRaw] = await Promise.all([
    Case.aggregate([{ $match: caseFilter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Evidence.aggregate([
      { $match: { caseId: { $in: caseIds }, createdAt: { $gte: from, $lte: to } } },
      { $group: { _id: { $dateToString: { format: MONTH_FORMAT, date: '$createdAt' } }, count: { $sum: 1 } } },
    ]),
    Evidence.aggregate([{ $match: { caseId: { $in: caseIds } } }, { $group: { _id: '$fileType', count: { $sum: 1 } } }]),
    Verification.aggregate([
      { $lookup: { from: 'evidences', localField: 'evidenceId', foreignField: '_id', as: 'evidence' } },
      { $unwind: '$evidence' },
      { $match: { 'evidence.caseId': { $in: caseIds }, verifiedAt: { $gte: from, $lte: to } } },
      {
        $group: {
          _id: { month: { $dateToString: { format: MONTH_FORMAT, date: '$verifiedAt' } }, status: '$verificationStatus' },
          count: { $sum: 1 },
        },
      },
    ]),
    CustodyEvent.aggregate([
      { $match: { caseId: { $in: caseIds }, action: CUSTODY_ACTION.TRANSFERRED, timestamp: { $gte: from, $lte: to } } },
      { $group: { _id: { $dateToString: { format: MONTH_FORMAT, date: '$timestamp' } }, count: { $sum: 1 } } },
    ]),
  ]);

  const months = buildMonthKeys(from, to);
  const verificationTrend = months.map((month) => ({
    month,
    verified: verificationRaw.find((v) => v._id.month === month && v._id.status === VERIFICATION_STATUS.VERIFIED)?.count ?? 0,
    failed:
      verificationRaw
        .filter((v) => v._id.month === month && v._id.status !== VERIFICATION_STATUS.VERIFIED)
        .reduce((sum, v) => sum + v.count, 0) ?? 0,
  }));

  // Security activity is a platform-wide signal — only surfaced to actors
  // who hold AUDIT_VIEW, same rule as the Operations dashboard above.
  let securityEventTrend = [];
  if (permissions.includes(PERMISSIONS.AUDIT_VIEW)) {
    const raw = await SecurityEvent.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $group: { _id: { $dateToString: { format: MONTH_FORMAT, date: '$createdAt' } }, count: { $sum: 1 } } },
    ]);
    securityEventTrend = fillMonthSeries(from, to, raw);
  }

  return {
    range: { from, to },
    caseStatus: ALL_CASE_STATUSES.map((status) => ({
      status,
      count: caseStatusRaw.find((s) => s._id === status)?.count ?? 0,
    })),
    evidenceUploadTrend: fillMonthSeries(from, to, evidenceUploadRaw),
    evidenceTypeDistribution: evidenceTypeRaw.map((t) => ({ fileType: t._id, count: t.count })),
    verificationTrend,
    securityEventTrend,
    custodyTransferTrend: fillMonthSeries(from, to, custodyTransferRaw),
  };
}
