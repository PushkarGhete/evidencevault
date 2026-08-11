import crypto from 'crypto';
import fs from 'fs';

/**
 * SHA-256 evidence-integrity fingerprinting service.
 *
 * IMPORTANT: SHA-256 here is used exclusively for evidence/file integrity and
 * internal token/audit hashing — never for user password storage (see
 * models/User.js, which uses bcrypt).
 */

export function generateBufferHash(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function generateFileHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

/**
 * Recomputes the SHA-256 hash of the file currently on disk and compares it
 * against the originally recorded hash. Always derives the "current" hash
 * from the actual file bytes — never accepts a caller-supplied hash as fact.
 */
export async function verifyFileHash(filePath, expectedHash) {
  const calculatedHash = await generateFileHash(filePath);
  return {
    match: calculatedHash === expectedHash,
    calculatedHash,
  };
}

export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
