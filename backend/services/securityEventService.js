import SecurityEvent from '../models/SecurityEvent.js';
import AuditLog from '../models/AuditLog.js';
import ApiError from '../utils/ApiError.js';
import { recordAuditEvent } from './auditService.js';
import {
  ROLES,
  AUDIT_ACTION,
  AUDIT_RESULT,
  SECURITY_EVENT_SEVERITY,
  ALL_SECURITY_EVENT_SEVERITIES,
} from '../utils/constants.js';

const USER_SUMMARY_FIELDS = 'name email role';

// Resolving/dismissing a security event is an action, not just oversight —
// deliberately narrower than AUDIT_VIEW (which an Auditor also holds, and an
// Auditor's role is explicitly read-only per the spec).
const CAN_RESOLVE_ROLES = new Set([ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN]);

function toPublicEvent(doc) {
  return {
    id: doc._id,
    eventType: doc.eventType,
    severity: doc.severity,
    user: doc.userId ? { id: doc.userId._id, name: doc.userId.name, email: doc.userId.email, role: doc.userId.role } : null,
    relatedResourceType: doc.relatedResourceType ?? null,
    relatedResourceId: doc.relatedResourceId ?? null,
    ipAddress: doc.ipAddress ?? null,
    userAgent: doc.userAgent ?? null,
    description: doc.description,
    metadata: doc.metadata ?? null,
    resolved: doc.resolved,
    resolvedBy: doc.resolvedBy ? { id: doc.resolvedBy._id, name: doc.resolvedBy.name } : null,
    resolvedAt: doc.resolvedAt ?? null,
    createdAt: doc.createdAt,
  };
}

export async function listSecurityEvents({ page, limit, eventType, severity, resolved, dateFrom, dateTo }) {
  const filter = {};
  if (eventType) filter.eventType = eventType;
  if (severity) filter.severity = severity;
  if (resolved !== undefined) filter.resolved = resolved === 'true';
  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = dateFrom;
    if (dateTo) filter.createdAt.$lte = dateTo;
  }

  const skip = (page - 1) * limit;
  const [events, total] = await Promise.all([
    SecurityEvent.find(filter).populate('userId', USER_SUMMARY_FIELDS).populate('resolvedBy', USER_SUMMARY_FIELDS).sort({ createdAt: -1 }).skip(skip).limit(limit),
    SecurityEvent.countDocuments(filter),
  ]);

  return {
    items: events.map(toPublicEvent),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function resolveSecurityEvent(actor, id, { notes }, context) {
  if (!CAN_RESOLVE_ROLES.has(actor.role)) {
    throw ApiError.forbidden('Only a Super Admin or Organization Admin can resolve security events');
  }

  const event = await SecurityEvent.findById(id);
  if (!event) throw ApiError.notFound('Security event not found');
  if (event.resolved) throw ApiError.badRequest('This security event has already been resolved');

  event.resolved = true;
  event.resolvedBy = actor._id;
  event.resolvedAt = new Date();
  if (notes) {
    event.metadata = { ...(event.metadata ?? {}), resolutionNotes: notes };
  }
  await event.save();

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.SECURITY_EVENT,
    resourceType: 'SecurityEvent',
    resourceId: event._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { eventType: event.eventType, action: 'resolved', notes },
    result: AUDIT_RESULT.SUCCESS,
  });

  const populated = await SecurityEvent.findById(event._id).populate('userId', USER_SUMMARY_FIELDS).populate('resolvedBy', USER_SUMMARY_FIELDS);
  return toPublicEvent(populated);
}

/**
 * Everything the Security Dashboard needs in one call: headline KPIs, a
 * severity breakdown, an event-type breakdown, a 7-day daily trend (for a
 * chart), and the most recent unresolved events. All real MongoDB
 * aggregation — no hardcoded numbers, per the project's standing rule.
 */
export async function getSecurityDashboard() {
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  // Built in UTC deliberately: MongoDB's $dateToString below defaults to UTC,
  // so computing day boundaries in the server's local timezone here would
  // silently misalign the two (off-by-one-day trend buckets).
  const sevenDaysAgoStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6, 0, 0, 0, 0)
  );

  const [
    totalEvents,
    unresolvedEvents,
    criticalUnresolved,
    bySeverityRaw,
    byTypeRaw,
    trendRaw,
    failedLoginsLast24h,
    recentUnresolved,
  ] = await Promise.all([
    SecurityEvent.countDocuments(),
    SecurityEvent.countDocuments({ resolved: false }),
    SecurityEvent.countDocuments({ resolved: false, severity: SECURITY_EVENT_SEVERITY.CRITICAL }),
    SecurityEvent.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
    SecurityEvent.aggregate([{ $group: { _id: '$eventType', count: { $sum: 1 } } }]),
    SecurityEvent.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgoStart } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    ]),
    AuditLog.countDocuments({ action: AUDIT_ACTION.FAILED_LOGIN, timestamp: { $gte: oneDayAgo } }),
    SecurityEvent.find({ resolved: false }).sort({ createdAt: -1 }).limit(5).populate('userId', USER_SUMMARY_FIELDS),
  ]);

  const bySeverity = ALL_SECURITY_EVENT_SEVERITIES.map((severity) => ({
    severity,
    count: bySeverityRaw.find((r) => r._id === severity)?.count ?? 0,
  }));

  const byType = byTypeRaw.map((r) => ({ eventType: r._id, count: r.count })).sort((a, b) => b.count - a.count);

  const trendByDay = new Map(trendRaw.map((r) => [r._id, r.count]));
  const trend = [];
  for (let i = 0; i < 7; i += 1) {
    const key = new Date(sevenDaysAgoStart.getTime() + i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    trend.push({ date: key, count: trendByDay.get(key) ?? 0 });
  }

  return {
    totalEvents,
    unresolvedEvents,
    criticalUnresolved,
    failedLoginsLast24h,
    bySeverity,
    byType,
    trend,
    recentUnresolved: recentUnresolved.map(toPublicEvent),
  };
}
