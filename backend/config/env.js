import dotenv from 'dotenv';

dotenv.config();

const required = ['MONGO_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET', 'ENCRYPTION_KEY'];

const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  // Fail fast: a misconfigured secret must never silently fall back to an insecure default.
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

if (Buffer.from(process.env.ENCRYPTION_KEY, 'hex').length !== 32) {
  throw new Error('ENCRYPTION_KEY must be a 64-character hex string representing 32 bytes (AES-256).');
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

  mongoUri: process.env.MONGO_URI,

  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',

  encryptionKey: process.env.ENCRYPTION_KEY,

  rsaPrivateKeyPath: process.env.RSA_PRIVATE_KEY_PATH || './keys/private.pem',
  rsaPublicKeyPath: process.env.RSA_PUBLIC_KEY_PATH || './keys/public.pem',

  storagePath: process.env.STORAGE_PATH || './storage',
  evidenceMaxFileSizeMb: parseInt(process.env.EVIDENCE_MAX_FILE_SIZE_MB, 10) || 100,
  reportsPath: process.env.REPORTS_PATH || './reports',

  bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12,

  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 200,

  isProduction: process.env.NODE_ENV === 'production',
};

export default env;
