import Evidence from '../models/Evidence.js';
import Case from '../models/Case.js';
import CustodyEvent from '../models/CustodyEvent.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { assertCaseAccess, getCaseScopeFilter, actorHasBroadCaseAccess } from './caseService.js';
import { generateBufferHash } from './hashService.js';
import { encryptBuffer } from './encryptionService.js';
import { saveEncryptedFile } from './storageService.js';
import { verifyEvidenceIntegrity } from './verificationService.js';
import { recordAuditEvent } from './auditService.js';
import { notifyUser } from './notificationService.js';
import { generateEvidenceId, generateEventId } from '../utils/idGenerator.js';
import { inferEvidenceType } from '../utils/evidenceTypeMap.js';
import {
  CUSTODY_ACTION,
  AUDIT_ACTION,
  AUDIT_RESULT,
  VERIFICATION_STATUS,
  USER_STATUS,
  NOTIFICATION_TYPE,
} from '../utils/constants.js';

const USER_SUMMARY_FIELDS = 'name email role';

function toPublicEvidence(doc) {
  return {
    id: doc._id,
    evidenceId: doc.evidenceId,
    caseId: doc.caseId?._id ?? doc.caseId,
    case: doc.caseId?.title ? { id: doc.caseId._id, caseId: doc.caseId.caseId, title: doc.caseId.title } : undefined,
    originalFileName: doc.originalFileName,
    fileType: doc.fileType,
    mimeType: doc.mimeType,
    fileSize: doc.fileSize,
    sha256Hash: doc.sha256Hash,
    status: doc.status,
    metadata: doc.metadata ?? {},
    uploadedBy: doc.uploadedBy
      ? { id: doc.uploadedBy._id, name: doc.uploadedBy.name, email: doc.uploadedBy.email }
      : null,
    currentCustodian: doc.currentCustodian
      ? { id: doc.currentCustodian._id, name: doc.currentCustodian.name, email: doc.currentCustodian.email }
      : null,
    lastVerifiedAt: doc.lastVerifiedAt ?? null,
    lastVerificationStatus: doc.lastVerificationStatus ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function findEvidenceOrThrow(id) {
  const evidence = await Evidence.findById(id)
    .populate('uploadedBy', USER_SUMMARY_FIELDS)
    .populate('currentCustodian', USER_SUMMARY_FIELDS)
    .populate('caseId', 'caseId title');
  if (!evidence) throw ApiError.notFound('Evidence not found');
  return evidence;
}

export async function uploadEvidence({ file, metadata, caseId }, actor, context) {
  if (!file) {
    throw ApiError.badRequest('An evidence file is required');
  }
  await assertCaseAccess(actor, caseId);

  const fileType = inferEvidenceType(file.mimetype, file.originalname);
  if (!fileType) {
    throw ApiError.badRequest(`File type not allowed: ${file.originalname} (${file.mimetype})`);
  }

  const sha256Hash = generateBufferHash(file.buffer);
  const { encryptedBuffer, iv, authTag, encryptedDataKey, algorithm } = encryptBuffer(file.buffer);
  const storagePath = await saveEncryptedFile(encryptedBuffer);
  const evidenceId = await generateEvidenceId();

  const evidence = await Evidence.create({
    evidenceId,
    caseId,
    originalFileName: file.originalname,
    fileType,
    mimeType: file.mimetype,
    fileSize: file.size,
    sha256Hash,
    encryptionAlgorithm: algorithm,
    encryptionIv: iv,
    encryptionAuthTag: authTag,
    encryptedDataKey,
    storagePath,
    encryptedFilePath: storagePath,
    uploadedBy: actor._id,
    currentCustodian: actor._id,
    metadata: metadata ?? {},
  });

  await Case.findByIdAndUpdate(caseId, { $inc: { evidenceCount: 1 } });

  await CustodyEvent.create({
    eventId: await generateEventId(),
    evidenceId: evidence._id,
    caseId,
    action: CUSTODY_ACTION.UPLOADED,
    toUser: actor._id,
    performedBy: actor._id,
    evidenceHash: sha256Hash,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
  });

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.EVIDENCE_UPLOADED,
    resourceType: 'Evidence',
    resourceId: evidence._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { evidenceId: evidence.evidenceId, caseId, sha256Hash, fileType, fileSize: file.size },
    result: AUDIT_RESULT.SUCCESS,
  });

  return toPublicEvidence(await findEvidenceOrThrow(evidence._id));
}

export async function listEvidence(actor, { page, limit, caseId, search }) {
  const filter = {};
  if (caseId) {
    await assertCaseAccess(actor, caseId);
    filter.caseId = caseId;
  } else {
    const accessibleCases = await Case.find(getCaseScopeFilter(actor)).select('_id');
    filter.caseId = { $in: accessibleCases.map((c) => c._id) };
  }
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ originalFileName: regex }, { evidenceId: regex }, { sha256Hash: regex }];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Evidence.find(filter)
      .populate('uploadedBy', USER_SUMMARY_FIELDS)
      .populate('currentCustodian', USER_SUMMARY_FIELDS)
      .populate('caseId', 'caseId title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Evidence.countDocuments(filter),
  ]);

  return {
    items: items.map(toPublicEvidence),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getEvidenceById(actor, id) {
  const evidence = await findEvidenceOrThrow(id);
  await assertCaseAccess(actor, evidence.caseId._id ?? evidence.caseId);
  return toPublicEvidence(evidence);
}

export async function downloadEvidence(actor, id, context) {
  const evidence = await findEvidenceOrThrow(id);
  await assertCaseAccess(actor, evidence.caseId._id ?? evidence.caseId);

  const { status, decryptedBuffer } = await verifyEvidenceIntegrity(id, actor, context, { notifyOnSuccess: false });
  if (status !== VERIFICATION_STATUS.VERIFIED || !decryptedBuffer) {
    throw ApiError.internal('Evidence failed an integrity check and cannot be served. This has been logged as a security event.');
  }

  await CustodyEvent.create({
    eventId: await generateEventId(),
    evidenceId: evidence._id,
    caseId: evidence.caseId._id ?? evidence.caseId,
    action: CUSTODY_ACTION.DOWNLOADED,
    performedBy: actor._id,
    evidenceHash: evidence.sha256Hash,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
  });

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.EVIDENCE_DOWNLOADED,
    resourceType: 'Evidence',
    resourceId: evidence._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { evidenceId: evidence.evidenceId },
    result: AUDIT_RESULT.SUCCESS,
  });

  return {
    buffer: decryptedBuffer,
    fileName: evidence.originalFileName,
    mimeType: evidence.mimeType,
  };
}

export async function verifyEvidence(actor, id, context) {
  const evidence = await findEvidenceOrThrow(id);
  await assertCaseAccess(actor, evidence.caseId._id ?? evidence.caseId);

  const { verification, status } = await verifyEvidenceIntegrity(id, actor, context);
  return {
    status,
    verification: {
      id: verification._id,
      originalHash: verification.originalHash,
      calculatedHash: verification.calculatedHash,
      verificationStatus: verification.verificationStatus,
      verifiedAt: verification.verifiedAt,
    },
  };
}

/**
 * Reassigns custody of an evidence item to a new custodian. Only the
 * evidence's current custodian, or a user with broad case oversight
 * (Super Admin / Org Admin / Auditor), may initiate a transfer — this is on
 * top of the route-level EVIDENCE_TRANSFER permission and the case-access
 * check, matching the layered authorization rule from the architecture audit.
 */
export async function transferCustody(actor, id, { toUserId, reason }, context) {
  const evidence = await findEvidenceOrThrow(id);
  const caseId = evidence.caseId._id ?? evidence.caseId;
  await assertCaseAccess(actor, caseId);

  const currentCustodianId = evidence.currentCustodian?._id ?? evidence.currentCustodian;
  if (String(currentCustodianId) !== String(actor._id) && !actorHasBroadCaseAccess(actor)) {
    throw ApiError.forbidden('Only the current custodian (or an Org/Super Admin) can transfer this evidence');
  }

  if (String(toUserId) === String(currentCustodianId)) {
    throw ApiError.badRequest('Evidence is already assigned to this custodian');
  }

  const newCustodian = await User.findById(toUserId);
  if (!newCustodian || newCustodian.status !== USER_STATUS.ACTIVE) {
    throw ApiError.badRequest('The selected custodian is not a valid, active user');
  }

  const fromUserId = currentCustodianId;
  evidence.currentCustodian = toUserId;
  await evidence.save();

  await CustodyEvent.create({
    eventId: await generateEventId(),
    evidenceId: evidence._id,
    caseId,
    action: CUSTODY_ACTION.TRANSFERRED,
    fromUser: fromUserId,
    toUser: toUserId,
    performedBy: actor._id,
    reason,
    evidenceHash: evidence.sha256Hash,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
  });

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.EVIDENCE_TRANSFERRED,
    resourceType: 'Evidence',
    resourceId: evidence._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { evidenceId: evidence.evidenceId, from: String(fromUserId), to: String(toUserId), reason },
    result: AUDIT_RESULT.SUCCESS,
  });

  if (String(toUserId) !== String(actor._id)) {
    await notifyUser(toUserId, {
      type: NOTIFICATION_TYPE.EVIDENCE_TRANSFERRED,
      title: 'Evidence custody transferred to you',
      message: `${evidence.evidenceId} — ${evidence.originalFileName} is now in your custody. Reason: ${reason}`,
      relatedResourceType: 'Evidence',
      relatedResourceId: evidence._id,
    });
  }

  return toPublicEvidence(await findEvidenceOrThrow(evidence._id));
}

export async function getEvidenceCustodyEvents(actor, id) {
  const evidence = await findEvidenceOrThrow(id);
  await assertCaseAccess(actor, evidence.caseId._id ?? evidence.caseId);

  const events = await CustodyEvent.find({ evidenceId: id })
    .sort({ timestamp: 1 })
    .populate('fromUser', USER_SUMMARY_FIELDS)
    .populate('toUser', USER_SUMMARY_FIELDS)
    .populate('performedBy', USER_SUMMARY_FIELDS);

  return events.map((e) => ({
    id: e._id,
    eventId: e.eventId,
    action: e.action,
    fromUser: e.fromUser ? { id: e.fromUser._id, name: e.fromUser.name, email: e.fromUser.email } : null,
    toUser: e.toUser ? { id: e.toUser._id, name: e.toUser.name, email: e.toUser.email } : null,
    performedBy: e.performedBy ? { id: e.performedBy._id, name: e.performedBy.name, email: e.performedBy.email } : null,
    reason: e.reason ?? null,
    evidenceHash: e.evidenceHash,
    timestamp: e.timestamp,
  }));
}
