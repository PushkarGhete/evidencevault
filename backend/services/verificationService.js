import Evidence from '../models/Evidence.js';
import Verification from '../models/Verification.js';
import CustodyEvent from '../models/CustodyEvent.js';
import SecurityEvent from '../models/SecurityEvent.js';
import { readEncryptedFile } from './storageService.js';
import { decryptBuffer } from './encryptionService.js';
import { generateBufferHash } from './hashService.js';
import { recordAuditEvent } from './auditService.js';
import { notifyUsers, notifyAdmins } from './notificationService.js';
import { generateEventId } from '../utils/idGenerator.js';
import {
  VERIFICATION_STATUS,
  CUSTODY_ACTION,
  AUDIT_ACTION,
  AUDIT_RESULT,
  SECURITY_EVENT_TYPE,
  SECURITY_EVENT_SEVERITY,
  NOTIFICATION_TYPE,
} from '../utils/constants.js';

/**
 * Decrypts the evidence file currently on disk, recomputes its SHA-256 hash,
 * and compares it against the hash recorded at upload time. This is the
 * mechanism behind both the explicit "Verify" action and every download —
 * evidence is never served without this check passing.
 *
 * Two independent integrity layers are in play: AES-256-GCM's auth tag
 * (checked inside decryptBuffer — throws on any ciphertext tampering) and
 * this SHA-256 comparison (catches anything else, e.g. a corrupted hash
 * record). Always records a `Verification` document either way, so there's
 * a durable history of every integrity check ever performed.
 */
export async function verifyEvidenceIntegrity(evidenceId, actor, context, { notifyOnSuccess = true } = {}) {
  const evidence = await Evidence.findById(evidenceId).select('+encryptionIv +encryptionAuthTag +encryptedDataKey +storagePath');
  if (!evidence) {
    throw new Error('Evidence not found');
  }

  let decryptedBuffer;
  let calculatedHash;
  let status;
  let failureReason = null;

  try {
    const encryptedBuffer = await readEncryptedFile(evidence.storagePath);
    decryptedBuffer = decryptBuffer({
      encryptedBuffer,
      iv: evidence.encryptionIv,
      authTag: evidence.encryptionAuthTag,
      encryptedDataKey: evidence.encryptedDataKey,
    });
    calculatedHash = generateBufferHash(decryptedBuffer);
    status = calculatedHash === evidence.sha256Hash ? VERIFICATION_STATUS.VERIFIED : VERIFICATION_STATUS.FAILED;
  } catch (error) {
    status = VERIFICATION_STATUS.ERROR;
    calculatedHash = null;
    failureReason = error.message;
  }

  const verification = await Verification.create({
    evidenceId: evidence._id,
    originalHash: evidence.sha256Hash,
    calculatedHash: calculatedHash ?? 'N/A',
    verificationStatus: status,
    verifiedBy: actor._id,
    notes: failureReason ? `Verification error: ${failureReason}` : undefined,
  });

  evidence.lastVerifiedAt = new Date();
  evidence.lastVerificationStatus = status;
  await evidence.save();

  await CustodyEvent.create({
    eventId: await generateEventId(),
    evidenceId: evidence._id,
    caseId: evidence.caseId,
    action: status === VERIFICATION_STATUS.VERIFIED ? CUSTODY_ACTION.VERIFIED : CUSTODY_ACTION.VERIFICATION_FAILED,
    performedBy: actor._id,
    reason: failureReason ?? undefined,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    evidenceHash: evidence.sha256Hash,
  });

  await recordAuditEvent({
    userId: actor._id,
    action: status === VERIFICATION_STATUS.VERIFIED ? AUDIT_ACTION.EVIDENCE_VERIFIED : AUDIT_ACTION.EVIDENCE_VERIFICATION_FAILED,
    resourceType: 'Evidence',
    resourceId: evidence._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { evidenceId: evidence.evidenceId, status, calculatedHash },
    result: status === VERIFICATION_STATUS.VERIFIED ? AUDIT_RESULT.SUCCESS : AUDIT_RESULT.FAILURE,
  });

  const interestedParties = [evidence.uploadedBy, evidence.currentCustodian].filter(
    (id) => id && String(id) !== String(actor._id)
  );

  if (status !== VERIFICATION_STATUS.VERIFIED) {
    const description = `Evidence integrity check failed for ${evidence.evidenceId}: ${failureReason ?? 'hash mismatch'}`;
    await SecurityEvent.create({
      eventType:
        status === VERIFICATION_STATUS.FAILED ? SECURITY_EVENT_TYPE.INTEGRITY_VIOLATION : SECURITY_EVENT_TYPE.FAILED_VERIFICATION,
      severity: SECURITY_EVENT_SEVERITY.CRITICAL,
      userId: actor._id,
      relatedResourceType: 'Evidence',
      relatedResourceId: evidence._id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      description,
    });

    await notifyUsers(interestedParties, {
      type: NOTIFICATION_TYPE.INTEGRITY_VIOLATION,
      title: 'Evidence integrity check failed',
      message: description,
      relatedResourceType: 'Evidence',
      relatedResourceId: evidence._id,
    });
    // Critical, platform-wide concern — every Super Admin/Org Admin should know.
    await notifyAdmins({
      type: NOTIFICATION_TYPE.SECURITY_ALERT,
      title: 'Evidence integrity violation',
      message: description,
      relatedResourceType: 'Evidence',
      relatedResourceId: evidence._id,
    });
  } else if (notifyOnSuccess) {
    // Suppressed when called implicitly from a routine download (every
    // download re-verifies integrity before serving the file) — only the
    // explicit "Verify" action and the download failure path are actually
    // notification-worthy; a passing check on every download would be noise.
    await notifyUsers(interestedParties, {
      type: NOTIFICATION_TYPE.VERIFICATION_COMPLETED,
      title: 'Evidence integrity verified',
      message: `${evidence.evidenceId} — ${evidence.originalFileName} passed its integrity check.`,
      relatedResourceType: 'Evidence',
      relatedResourceId: evidence._id,
    });
  }

  return { verification, status, decryptedBuffer: status === VERIFICATION_STATUS.VERIFIED ? decryptedBuffer : null };
}
