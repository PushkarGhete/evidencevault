import Case from '../models/Case.js';
import User from '../models/User.js';
import CustodyEvent from '../models/CustodyEvent.js';
import ApiError from '../utils/ApiError.js';
import { generateCaseId } from '../utils/idGenerator.js';
import { recordAuditEvent } from './auditService.js';
import { notifyUsers } from './notificationService.js';
import { ROLES, CASE_STATUS, AUDIT_ACTION, AUDIT_RESULT, NOTIFICATION_TYPE } from '../utils/constants.js';

// Roles with organization/platform-wide oversight can see every case.
// Everyone else only sees cases they created or are assigned to — this is
// the case-level IDOR guard called out in the architecture audit.
const BROAD_ACCESS_ROLES = new Set([ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.AUDITOR]);

const USER_SUMMARY_FIELDS = 'name email role';

function hasBroadAccess(actor) {
  return BROAD_ACCESS_ROLES.has(actor.role);
}

function scopeFilter(actor) {
  if (hasBroadAccess(actor)) return {};
  return { $or: [{ assignedInvestigators: actor._id }, { createdBy: actor._id }] };
}

function canAccessCase(actor, caseDoc) {
  if (hasBroadAccess(actor)) return true;
  const investigatorIds = (caseDoc.assignedInvestigators ?? []).map((u) => String(u._id ?? u));
  return investigatorIds.includes(String(actor._id)) || String(caseDoc.createdBy?._id ?? caseDoc.createdBy) === String(actor._id);
}

async function findCaseOrThrow(id) {
  const caseDoc = await Case.findById(id).populate('createdBy', USER_SUMMARY_FIELDS).populate('assignedInvestigators', USER_SUMMARY_FIELDS).populate('closedBy', USER_SUMMARY_FIELDS);
  if (!caseDoc) throw ApiError.notFound('Case not found');
  return caseDoc;
}

/**
 * Shared case-level access guard for other modules (e.g. evidenceService).
 * Every evidence-related endpoint must check case access before evidence
 * access — this is that check. Returns the (lean, unpopulated) case doc so
 * callers can read `evidenceCount` etc. without a second query.
 */
/**
 * Exposes the case-level scoping filter (see `scopeFilter` above) for other
 * modules that need to enumerate "every case this actor can see" — e.g.
 * evidenceService listing evidence across all of a user's accessible cases.
 */
export function getCaseScopeFilter(actor) {
  return scopeFilter(actor);
}

/**
 * Exposes the broad-oversight-role check for other modules — used by
 * evidenceService to decide who besides the current custodian is allowed to
 * initiate a custody transfer.
 */
export function actorHasBroadCaseAccess(actor) {
  return hasBroadAccess(actor);
}

export async function assertCaseAccess(actor, caseId) {
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw ApiError.notFound('Case not found');
  if (!canAccessCase(actor, caseDoc)) {
    throw ApiError.forbidden('You do not have access to this case');
  }
  return caseDoc;
}

function toPublicCase(caseDoc) {
  return {
    id: caseDoc._id,
    caseId: caseDoc.caseId,
    title: caseDoc.title,
    description: caseDoc.description ?? '',
    caseType: caseDoc.caseType,
    priority: caseDoc.priority,
    status: caseDoc.status,
    createdBy: caseDoc.createdBy
      ? { id: caseDoc.createdBy._id, name: caseDoc.createdBy.name, email: caseDoc.createdBy.email }
      : null,
    assignedInvestigators: (caseDoc.assignedInvestigators ?? []).map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
    })),
    evidenceCount: caseDoc.evidenceCount,
    closedAt: caseDoc.closedAt ?? null,
    closedBy: caseDoc.closedBy ? { id: caseDoc.closedBy._id, name: caseDoc.closedBy.name } : null,
    createdAt: caseDoc.createdAt,
    updatedAt: caseDoc.updatedAt,
  };
}

async function assertInvestigatorsExist(ids) {
  if (!ids || ids.length === 0) return;
  const count = await User.countDocuments({ _id: { $in: ids } });
  if (count !== new Set(ids).size) {
    throw ApiError.badRequest('One or more assigned investigators do not exist');
  }
}

export async function listCases(actor, { page, limit, status, priority, caseType, search, assignedTo }) {
  const filter = { ...scopeFilter(actor) };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (caseType) filter.caseType = caseType;
  if (assignedTo) filter.assignedInvestigators = assignedTo;
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const searchOr = [{ title: regex }, { caseId: regex }, { caseType: regex }];
    filter.$and = [...(filter.$and ?? []), { $or: searchOr }];
  }

  const skip = (page - 1) * limit;
  const [cases, total] = await Promise.all([
    Case.find(filter)
      .populate('createdBy', USER_SUMMARY_FIELDS)
      .populate('assignedInvestigators', USER_SUMMARY_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Case.countDocuments(filter),
  ]);

  return {
    items: cases.map(toPublicCase),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getCaseById(actor, id) {
  const caseDoc = await findCaseOrThrow(id);
  if (!canAccessCase(actor, caseDoc)) {
    throw ApiError.forbidden('You do not have access to this case');
  }
  return toPublicCase(caseDoc);
}

export async function createCase({ title, description, caseType, priority, assignedInvestigators }, actor, context) {
  await assertInvestigatorsExist(assignedInvestigators);

  const caseId = await generateCaseId();
  const caseDoc = await Case.create({
    caseId,
    title,
    description,
    caseType,
    priority,
    createdBy: actor._id,
    assignedInvestigators: assignedInvestigators ?? [],
  });

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.CASE_CREATED,
    resourceType: 'Case',
    resourceId: caseDoc._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { caseId: caseDoc.caseId, title: caseDoc.title },
    result: AUDIT_RESULT.SUCCESS,
  });

  if (assignedInvestigators?.length > 0) {
    await notifyUsers(
      assignedInvestigators.filter((id) => String(id) !== String(actor._id)),
      {
        type: NOTIFICATION_TYPE.CASE_ASSIGNED,
        title: 'Assigned to a case',
        message: `You've been assigned to case ${caseDoc.caseId} — ${caseDoc.title}.`,
        relatedResourceType: 'Case',
        relatedResourceId: caseDoc._id,
      }
    );
  }

  return getCaseById(actor, caseDoc._id);
}

export async function updateCase(actor, id, updates, context) {
  const caseDoc = await findCaseOrThrow(id);
  if (!canAccessCase(actor, caseDoc)) {
    throw ApiError.forbidden('You do not have access to this case');
  }

  const changed = {};
  for (const field of ['title', 'description', 'caseType', 'priority']) {
    if (updates[field] !== undefined && updates[field] !== caseDoc[field]) {
      changed[field] = { from: caseDoc[field], to: updates[field] };
      caseDoc[field] = updates[field];
    }
  }
  await caseDoc.save();

  if (Object.keys(changed).length > 0) {
    await recordAuditEvent({
      userId: actor._id,
      action: AUDIT_ACTION.CASE_UPDATED,
      resourceType: 'Case',
      resourceId: caseDoc._id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      metadata: { caseId: caseDoc.caseId, changed },
      result: AUDIT_RESULT.SUCCESS,
    });
  }

  return getCaseById(actor, caseDoc._id);
}

export async function updateCaseStatus(actor, id, status, context) {
  const caseDoc = await findCaseOrThrow(id);
  if (!canAccessCase(actor, caseDoc)) {
    throw ApiError.forbidden('You do not have access to this case');
  }

  const previousStatus = caseDoc.status;
  caseDoc.status = status;
  if (status === CASE_STATUS.CLOSED && previousStatus !== CASE_STATUS.CLOSED) {
    caseDoc.closedAt = new Date();
    caseDoc.closedBy = actor._id;
  } else if (status !== CASE_STATUS.CLOSED) {
    caseDoc.closedAt = undefined;
    caseDoc.closedBy = undefined;
  }
  await caseDoc.save();

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.CASE_UPDATED,
    resourceType: 'Case',
    resourceId: caseDoc._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { caseId: caseDoc.caseId, field: 'status', from: previousStatus, to: status },
    result: AUDIT_RESULT.SUCCESS,
  });

  const interestedParties = [...(caseDoc.assignedInvestigators ?? []), caseDoc.createdBy].filter(
    (id) => String(id) !== String(actor._id)
  );
  await notifyUsers(interestedParties, {
    type: NOTIFICATION_TYPE.CASE_STATUS_CHANGE,
    title: 'Case status changed',
    message: `Case ${caseDoc.caseId} — ${caseDoc.title} moved from ${previousStatus} to ${status}.`,
    relatedResourceType: 'Case',
    relatedResourceId: caseDoc._id,
  });

  return getCaseById(actor, caseDoc._id);
}

export async function updateCaseInvestigators(actor, id, assignedInvestigators, context) {
  const caseDoc = await findCaseOrThrow(id);
  if (!canAccessCase(actor, caseDoc)) {
    throw ApiError.forbidden('You do not have access to this case');
  }
  await assertInvestigatorsExist(assignedInvestigators);

  const previous = (caseDoc.assignedInvestigators ?? []).map((u) => String(u._id ?? u));
  caseDoc.assignedInvestigators = assignedInvestigators;
  await caseDoc.save();

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.CASE_UPDATED,
    resourceType: 'Case',
    resourceId: caseDoc._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { caseId: caseDoc.caseId, field: 'assignedInvestigators', from: previous, to: assignedInvestigators },
    result: AUDIT_RESULT.SUCCESS,
  });

  const newlyAdded = assignedInvestigators.filter((id) => !previous.includes(String(id)) && String(id) !== String(actor._id));
  await notifyUsers(newlyAdded, {
    type: NOTIFICATION_TYPE.CASE_ASSIGNED,
    title: 'Assigned to a case',
    message: `You've been assigned to case ${caseDoc.caseId} — ${caseDoc.title}.`,
    relatedResourceType: 'Case',
    relatedResourceId: caseDoc._id,
  });

  return getCaseById(actor, caseDoc._id);
}

/**
 * Every custody event across every evidence item in this case, chronological
 * — feeds both the Custody tab (grouped per evidence, with the transfer
 * action) and the Timeline tab (a single visual vertical feed) on the
 * frontend.
 */
export async function getCaseCustodyEvents(actor, caseId) {
  await assertCaseAccess(actor, caseId);

  const events = await CustodyEvent.find({ caseId })
    .sort({ timestamp: 1 })
    .populate('fromUser', USER_SUMMARY_FIELDS)
    .populate('toUser', USER_SUMMARY_FIELDS)
    .populate('performedBy', USER_SUMMARY_FIELDS)
    .populate('evidenceId', 'evidenceId originalFileName');

  return events.map((e) => ({
    id: e._id,
    eventId: e.eventId,
    action: e.action,
    evidence: e.evidenceId
      ? { id: e.evidenceId._id, evidenceId: e.evidenceId.evidenceId, originalFileName: e.evidenceId.originalFileName }
      : null,
    fromUser: e.fromUser ? { id: e.fromUser._id, name: e.fromUser.name, email: e.fromUser.email } : null,
    toUser: e.toUser ? { id: e.toUser._id, name: e.toUser.name, email: e.toUser.email } : null,
    performedBy: e.performedBy ? { id: e.performedBy._id, name: e.performedBy.name, email: e.performedBy.email } : null,
    reason: e.reason ?? null,
    evidenceHash: e.evidenceHash,
    timestamp: e.timestamp,
  }));
}

export async function deleteCase(actor, id, context) {
  const caseDoc = await findCaseOrThrow(id);
  if (!canAccessCase(actor, caseDoc)) {
    throw ApiError.forbidden('You do not have access to this case');
  }
  if (caseDoc.evidenceCount > 0) {
    throw ApiError.badRequest('Cannot delete a case that still has evidence attached to it');
  }

  await caseDoc.deleteOne();

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.CASE_DELETED,
    resourceType: 'Case',
    resourceId: caseDoc._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { caseId: caseDoc.caseId, title: caseDoc.title },
    result: AUDIT_RESULT.SUCCESS,
  });
}
