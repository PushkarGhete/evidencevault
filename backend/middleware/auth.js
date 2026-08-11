import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { getEffectivePermissions } from '../services/permissionService.js';
import { USER_STATUS } from '../utils/constants.js';

/**
 * Verifies the JWT access token, loads the current user record fresh from
 * the database (so status/role changes take effect immediately rather than
 * only after the token expires), and attaches `req.user` + `req.permissions`.
 *
 * Every protected route MUST use this — never trust a decoded token's role
 * claim alone, since the account may have been deactivated or its role
 * changed since the token was issued.
 */
export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Authentication required');
  }
  const token = header.slice('Bearer '.length);

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid or expired authentication token');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw ApiError.unauthorized('Account no longer exists');
  }
  if (user.status !== USER_STATUS.ACTIVE) {
    throw ApiError.forbidden('Account is not active');
  }
  if (user.isLocked()) {
    throw ApiError.forbidden('Account is temporarily locked');
  }

  req.user = user;
  req.permissions = await getEffectivePermissions(user);
  next();
});

/**
 * Route-level permission gate. Must be used AFTER `authenticate`.
 * Frontend permission checks are UI-only convenience — this is the real
 * authorization boundary. Requires ALL listed permissions.
 */
export function authorize(...requiredPermissions) {
  return (req, res, next) => {
    if (!req.user || !req.permissions) {
      return next(ApiError.unauthorized('Authentication required'));
    }
    const hasAll = requiredPermissions.every((p) => req.permissions.includes(p));
    if (!hasAll) {
      return next(ApiError.forbidden('You do not have permission to perform this action'));
    }
    next();
  };
}

/**
 * Same as `authorize`, but passes if the user has ANY one of the listed
 * permissions. Useful for shared read-only endpoints (e.g. a dropdown of
 * assignable users) that several distinct permissions should each unlock.
 */
export function authorizeAny(...requiredPermissions) {
  return (req, res, next) => {
    if (!req.user || !req.permissions) {
      return next(ApiError.unauthorized('Authentication required'));
    }
    const hasAny = requiredPermissions.some((p) => req.permissions.includes(p));
    if (!hasAny) {
      return next(ApiError.forbidden('You do not have permission to perform this action'));
    }
    next();
  };
}
