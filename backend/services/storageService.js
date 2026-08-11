import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import env from '../config/env.js';

/**
 * Local-disk storage abstraction for encrypted evidence blobs.
 *
 * Every function here is deliberately provider-agnostic in its inputs and
 * outputs (relative key in, relative key out) so a future S3/Azure/GCS-backed
 * implementation can be swapped in without touching `services/evidenceService.js`
 * or any controller.
 *
 * Files are stored under server-generated UUID names, grouped by year/month —
 * never the user-supplied original filename — so there is no path-traversal
 * or filename-collision surface.
 */

const ROOT = path.resolve(env.storagePath);

function absolutePathFor(relativeKey) {
  const resolved = path.resolve(ROOT, relativeKey);
  if (!resolved.startsWith(ROOT)) {
    // Defense in depth: a relativeKey should always be one we generated
    // ourselves, but never resolve outside the storage root regardless.
    throw new Error('Resolved storage path escapes the storage root');
  }
  return resolved;
}

export async function saveEncryptedFile(buffer) {
  const now = new Date();
  const subdir = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  const filename = `${crypto.randomUUID()}.enc`;
  const relativeKey = `${subdir}/${filename}`;
  const absolutePath = absolutePathFor(relativeKey);

  await fs.promises.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.promises.writeFile(absolutePath, buffer, { mode: 0o600 });

  return relativeKey;
}

export async function readEncryptedFile(relativeKey) {
  return fs.promises.readFile(absolutePathFor(relativeKey));
}

export async function deleteEncryptedFile(relativeKey) {
  try {
    await fs.promises.unlink(absolutePathFor(relativeKey));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
