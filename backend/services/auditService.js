import AuditLog from '../models/AuditLog.js';
import { generateBufferHash } from './hashService.js';
import logger from '../utils/logger.js';
import { AUDIT_RESULT } from '../utils/constants.js';

// Genesis hash for the very first audit record ever written.
const GENESIS_HASH = '0'.repeat(64);

/**
 * Hash-linked audit trail (NOT blockchain): each new record's hash is derived
 * from the previous record's hash plus this record's own data. Recomputing
 * the chain from genesis and comparing stored hashes reveals any retroactive
 * edit, deletion, or reordering of audit history.
 *
 * Note: under very high write concurrency there is a narrow window between
 * reading the last hash and inserting the new record where two writers could
 * read the same "previous" hash. For this system's expected write volume
 * (security/audit events, not high-frequency telemetry) this is an accepted
 * tradeoff; a stricter guarantee would require a single-writer queue or a
 * transactional counter.
 */
export async function recordAuditEvent({
  userId = null,
  action,
  resourceType = null,
  resourceId = null,
  ipAddress = null,
  userAgent = null,
  metadata = null,
  result = AUDIT_RESULT.SUCCESS,
}) {
  try {
    const lastEntry = await AuditLog.findOne().sort({ createdAt: -1, _id: -1 }).select('currentHash').lean();
    const previousHash = lastEntry?.currentHash || GENESIS_HASH;
    const timestamp = new Date();

    const payload = JSON.stringify({
      userId: userId ? String(userId) : null,
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : null,
      timestamp: timestamp.toISOString(),
      ipAddress,
      userAgent,
      metadata,
      result,
      previousHash,
    });
    const currentHash = generateBufferHash(Buffer.from(payload));

    return await AuditLog.create({
      userId,
      action,
      resourceType,
      resourceId,
      timestamp,
      ipAddress,
      userAgent,
      metadata,
      result,
      previousHash,
      currentHash,
    });
  } catch (error) {
    // Audit logging must never crash the primary request flow.
    logger.error(`Failed to record audit event [${action}]: ${error.message}`);
    return null;
  }
}

/**
 * Walks the entire audit log in insertion order and verifies that each
 * record's currentHash correctly derives from its stored previousHash and
 * data. Used by the Security Dashboard to prove the audit trail is intact.
 */
export async function verifyAuditChain() {
  const entries = await AuditLog.find().sort({ createdAt: 1, _id: 1 }).lean();
  let expectedPreviousHash = GENESIS_HASH;
  const brokenAt = [];

  for (const entry of entries) {
    if (entry.previousHash !== expectedPreviousHash) {
      brokenAt.push({ id: entry._id, reason: 'previousHash mismatch' });
    }
    const payload = JSON.stringify({
      userId: entry.userId ? String(entry.userId) : null,
      action: entry.action,
      resourceType: entry.resourceType ?? null,
      resourceId: entry.resourceId ? String(entry.resourceId) : null,
      timestamp: new Date(entry.timestamp).toISOString(),
      ipAddress: entry.ipAddress ?? null,
      userAgent: entry.userAgent ?? null,
      metadata: entry.metadata ?? null,
      result: entry.result,
      previousHash: entry.previousHash,
    });
    const recomputedHash = generateBufferHash(Buffer.from(payload));
    if (recomputedHash !== entry.currentHash) {
      brokenAt.push({ id: entry._id, reason: 'currentHash mismatch (tampered)' });
    }
    expectedPreviousHash = entry.currentHash;
  }

  return { intact: brokenAt.length === 0, totalEntries: entries.length, brokenAt };
}
