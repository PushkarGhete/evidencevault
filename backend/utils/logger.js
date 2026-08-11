import winston from 'winston';
import env from '../config/env.js';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

// Fields that must never reach log output, even if accidentally passed in metadata.
const REDACTED_KEYS = new Set([
  'password',
  'newPassword',
  'currentPassword',
  'token',
  'accessToken',
  'refreshToken',
  'jwtSecret',
  'encryptionKey',
  'privateKey',
  'rsaPrivateKey',
  'sha256Hash',
  'fileBuffer',
]);

function redact(meta) {
  if (!meta || typeof meta !== 'object') return meta;
  const clone = Array.isArray(meta) ? [] : {};
  for (const [key, value] of Object.entries(meta)) {
    if (REDACTED_KEYS.has(key)) {
      clone[key] = '[REDACTED]';
    } else if (value && typeof value === 'object') {
      clone[key] = redact(value);
    } else {
      clone[key] = value;
    }
  }
  return clone;
}

const redactFormat = winston.format((info) => {
  const { level, message, timestamp: ts, stack, ...meta } = info;
  return { level, message, timestamp: ts, stack, ...redact(meta) };
})();

const consoleFormat = printf(({ level, message, timestamp: ts, stack }) => {
  return `${ts} [${level}]: ${stack || message}`;
});

const logger = winston.createLogger({
  level: env.isProduction ? 'info' : 'debug',
  format: combine(timestamp(), errors({ stack: true }), redactFormat, json()),
  transports: [
    new winston.transports.Console({
      format: env.isProduction
        ? combine(timestamp(), redactFormat, json())
        : combine(colorize(), timestamp(), redactFormat, consoleFormat),
    }),
  ],
});

export default logger;
