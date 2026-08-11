import env from '../config/env.js';
import logger from '../utils/logger.js';
import ApiError from '../utils/ApiError.js';

export function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => e.message);
  }

  // Mongoose duplicate key errors
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0];
    message = field ? `${field} already exists` : 'Duplicate resource';
  }

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier';
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token expired';
  }

  // MongoDB driver / connectivity errors (e.g. IP not whitelisted, network
  // blip, TLS handshake failure). These carry low-level driver/OpenSSL text
  // that must never reach a client, even in development — log full details
  // server-side and return a clear, generic message instead.
  const isMongoConnectivityError =
    err.name === 'MongoServerSelectionError' ||
    err.name === 'MongoNetworkError' ||
    err.name === 'MongooseServerSelectionError' ||
    /ssl|tls/i.test(err.message || '');
  if (isMongoConnectivityError) {
    statusCode = 503;
    logger.error(`Database connectivity error: ${err.message}`, { stack: err.stack });
    message = 'Database temporarily unavailable. Please try again shortly.';
  }

  // Never leak internal error details in production for unexpected (non-operational) errors.
  if (statusCode === 500 && !err.isOperational) {
    logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });
    message = env.isProduction ? 'Internal server error' : message;
  } else {
    logger.warn(`Handled error [${statusCode}]: ${message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(env.isProduction ? {} : { stack: err.stack }),
  });
}
