import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import env from '../config/env.js';
import logger from '../utils/logger.js';

/**
 * RSA key-pair provisioning and access, used to wrap/unwrap each evidence
 * file's per-file AES-256 data key (envelope encryption — see
 * services/encryptionService.js).
 *
 * - The public key is stored on disk as a plain PEM file (safe — it can only
 *   encrypt, never decrypt).
 * - The private key is never stored in plaintext: it's AES-256-GCM encrypted
 *   at rest using ENCRYPTION_KEY (the same master secret already required in
 *   `.env`) and only exists decrypted in memory, for the lifetime of this
 *   process, after the first call that needs it.
 * - If no key pair exists yet (fresh clone / fresh environment), one is
 *   generated automatically on first use so there's no separate manual
 *   provisioning step to forget.
 */

const publicKeyPath = path.resolve(env.rsaPublicKeyPath);
const privateKeyEncPath = path.resolve(env.rsaPrivateKeyPath.replace(/\.pem$/i, '.enc'));

let cachedPublicKey = null;
let cachedPrivateKey = null;

function encryptPrivateKeyPem(pem) {
  const masterKey = Buffer.from(env.encryptionKey, 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', masterKey, iv);
  const ciphertext = Buffer.concat([cipher.update(pem, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return JSON.stringify({
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    data: ciphertext.toString('base64'),
  });
}

function decryptPrivateKeyPem(envelopeJson) {
  const masterKey = Buffer.from(env.encryptionKey, 'hex');
  const { iv, authTag, data } = JSON.parse(envelopeJson);
  const decipher = crypto.createDecipheriv('aes-256-gcm', masterKey, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(authTag, 'base64'));
  const plaintext = Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]);
  return plaintext.toString('utf8');
}

function ensureKeyPairExists() {
  if (fs.existsSync(publicKeyPath) && fs.existsSync(privateKeyEncPath)) return;

  logger.warn('No RSA key pair found — generating a new one for evidence encryption (first run on this environment).');

  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  fs.mkdirSync(path.dirname(publicKeyPath), { recursive: true });
  fs.mkdirSync(path.dirname(privateKeyEncPath), { recursive: true });
  fs.writeFileSync(publicKeyPath, publicKey, { mode: 0o600 });
  fs.writeFileSync(privateKeyEncPath, encryptPrivateKeyPem(privateKey), { mode: 0o600 });

  logger.warn(
    `RSA key pair generated. Public key: ${publicKeyPath}. Private key (AES-encrypted at rest): ${privateKeyEncPath}.`
  );
}

export function getPublicKey() {
  if (cachedPublicKey) return cachedPublicKey;
  ensureKeyPairExists();
  cachedPublicKey = fs.readFileSync(publicKeyPath, 'utf8');
  return cachedPublicKey;
}

export function getPrivateKey() {
  if (cachedPrivateKey) return cachedPrivateKey;
  ensureKeyPairExists();
  cachedPrivateKey = decryptPrivateKeyPem(fs.readFileSync(privateKeyEncPath, 'utf8'));
  return cachedPrivateKey;
}
