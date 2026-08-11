import multer from 'multer';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { inferEvidenceType } from '../utils/evidenceTypeMap.js';

/**
 * Evidence file upload middleware. Uses memory storage (not disk) because
 * the raw buffer is needed twice before anything touches disk: once for the
 * SHA-256 hash, once for AES-256 encryption — see services/evidenceService.js.
 *
 * This keeps uploads capped by `EVIDENCE_MAX_FILE_SIZE_MB` (default 100MB) to
 * bound memory use; multi-gigabyte forensic disk images would need a
 * streaming hash+encrypt pipeline instead, which is a known follow-up.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.evidenceMaxFileSizeMb * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const evidenceType = inferEvidenceType(file.mimetype, file.originalname);
    if (!evidenceType) {
      cb(ApiError.badRequest(`File type not allowed: ${file.originalname} (${file.mimetype})`));
      return;
    }
    cb(null, true);
  },
});

export const singleEvidenceFile = upload.single('file');

/** Normalizes multer's error shape into the app's standard ApiError/JSON error response. */
export function handleUploadError(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(ApiError.badRequest(`File exceeds the maximum allowed size of ${env.evidenceMaxFileSizeMb}MB`));
    }
    return next(ApiError.badRequest(`Upload error: ${err.message}`));
  }
  return next(err);
}
