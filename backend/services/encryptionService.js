import crypto from 'crypto';
import { getPublicKey, getPrivateKey } from './keyService.js';

/**
 * Envelope encryption for evidence files at rest:
 *   1. A random 32-byte AES-256 "data key" is generated per file.
 *   2. The file bytes are encrypted with that data key (AES-256-GCM, which
 *      also gives built-in tamper detection via the auth tag).
 *   3. The data key itself is encrypted (RSA-OAEP/SHA-256) with the
 *      platform's RSA public key before being stored — this is the "RSA key
 *      protection" layer. The plaintext data key is discarded immediately
 *      after use and never persisted anywhere.
 *
 * Decryption reverses the process: the RSA private key unwraps the data key
 * in memory, which is then used to decrypt the file bytes.
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

export function encryptBuffer(plainBuffer) {
  const dataKey = crypto.randomBytes(32);
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, dataKey, iv);
  const encryptedBuffer = Buffer.concat([cipher.update(plainBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const encryptedDataKey = crypto.publicEncrypt(
    { key: getPublicKey(), padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
    dataKey
  );

  return {
    encryptedBuffer,
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    encryptedDataKey: encryptedDataKey.toString('base64'),
    algorithm: ALGORITHM,
  };
}

export function decryptBuffer({ encryptedBuffer, iv, authTag, encryptedDataKey }) {
  const dataKey = crypto.privateDecrypt(
    { key: getPrivateKey(), padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
    Buffer.from(encryptedDataKey, 'base64')
  );

  const decipher = crypto.createDecipheriv(ALGORITHM, dataKey, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(authTag, 'base64'));
  // Throws if the auth tag doesn't match — i.e. the ciphertext was tampered
  // with or corrupted. This is the first line of integrity defense, ahead of
  // the SHA-256 re-verification in services/verificationService.js.
  return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
}
