import path from 'path';
import { EVIDENCE_TYPE } from './constants.js';

/**
 * MIME-type + extension allowlist for evidence uploads, and the mapping used
 * to infer the required `fileType` enum on the Evidence model. Deliberately
 * conservative: unknown/unlisted extensions are rejected rather than falling
 * through to "Other", since evidence files are stored and later served back
 * out (a permissive allowlist here would be a stored-malware risk).
 */

const RULES = [
  {
    type: EVIDENCE_TYPE.IMAGE,
    mimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/tiff', 'image/bmp'],
    extensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.tiff', '.tif', '.bmp'],
  },
  {
    type: EVIDENCE_TYPE.VIDEO,
    mimeTypes: ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm', 'video/x-matroska', 'video/mpeg'],
    extensions: ['.mp4', '.mov', '.avi', '.webm', '.mkv', '.mpeg', '.mpg'],
  },
  {
    type: EVIDENCE_TYPE.AUDIO,
    mimeTypes: ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/mp4', 'audio/webm', 'audio/aac'],
    extensions: ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac'],
  },
  {
    type: EVIDENCE_TYPE.PDF,
    mimeTypes: ['application/pdf'],
    extensions: ['.pdf'],
  },
  {
    type: EVIDENCE_TYPE.DOCUMENT,
    mimeTypes: [
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/rtf',
      'application/vnd.oasis.opendocument.text',
    ],
    extensions: ['.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.rtf', '.odt'],
  },
  {
    type: EVIDENCE_TYPE.ARCHIVE,
    mimeTypes: [
      'application/zip',
      'application/x-zip-compressed',
      'application/x-rar-compressed',
      'application/x-7z-compressed',
      'application/gzip',
      'application/x-tar',
    ],
    extensions: ['.zip', '.rar', '.7z', '.gz', '.tar'],
  },
  {
    type: EVIDENCE_TYPE.LOG,
    mimeTypes: ['text/plain'],
    extensions: ['.log'],
  },
  {
    type: EVIDENCE_TYPE.TEXT,
    mimeTypes: ['text/plain', 'text/csv'],
    extensions: ['.txt', '.csv'],
  },
  {
    type: EVIDENCE_TYPE.DISK_IMAGE,
    mimeTypes: ['application/octet-stream', 'application/x-raw-disk-image'],
    extensions: ['.img', '.iso', '.dd', '.e01', '.raw', '.vmdk', '.dmg'],
  },
];

// Extensions considered too dangerous to accept regardless of declared MIME
// type (executable/script content that could be abused if ever re-served).
const BLOCKED_EXTENSIONS = new Set([
  '.exe', '.dll', '.bat', '.cmd', '.sh', '.ps1', '.js', '.msi', '.scr', '.com', '.vbs', '.jar', '.app',
]);

export function inferEvidenceType(mimeType, originalFileName) {
  const ext = path.extname(originalFileName || '').toLowerCase();

  if (BLOCKED_EXTENSIONS.has(ext)) {
    return null;
  }

  for (const rule of RULES) {
    if (rule.extensions.includes(ext) && (rule.mimeTypes.includes(mimeType) || mimeType === 'application/octet-stream')) {
      return rule.type;
    }
  }

  // Extension matched a category but MIME type didn't align with anything —
  // still reject rather than silently reclassifying as "Other".
  return null;
}

export function isExtensionRecognized(originalFileName) {
  const ext = path.extname(originalFileName || '').toLowerCase();
  return RULES.some((rule) => rule.extensions.includes(ext));
}
