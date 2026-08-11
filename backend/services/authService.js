import User from '../models/User.js';
import SecurityEvent from '../models/SecurityEvent.js';
import ApiError from '../utils/ApiError.js';
import logger from '../utils/logger.js';
import env from '../config/env.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { hashToken, generateRandomToken } from './hashService.js';
import { getEffectivePermissions } from './permissionService.js';
import { recordAuditEvent } from './auditService.js';
import { notifyAdmins } from './notificationService.js';
import {
  AUDIT_ACTION,
  AUDIT_RESULT,
  USER_STATUS,
  ROLES,
  SECURITY_EVENT_TYPE,
  SECURITY_EVENT_SEVERITY,
  NOTIFICATION_TYPE,
} from '../utils/constants.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const PASSWORD_RESET_EXPIRY_MS = 30 * 60 * 1000;

function toPublicUser(user, permissions) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    organization: user.organization ?? null,
    permissions,
    createdAt: user.createdAt,
  };
}

export async function registerUser({ name, email, password, organization }, context) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const user = new User({ name, email, organization, role: ROLES.VIEWER });
  user.password = password;
  await user.save();

  await recordAuditEvent({
    userId: user._id,
    action: AUDIT_ACTION.USER_CREATED,
    resourceType: 'User',
    resourceId: user._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { email: user.email, role: user.role, via: 'self-registration' },
    result: AUDIT_RESULT.SUCCESS,
  });

  const permissions = await getEffectivePermissions(user);
  return toPublicUser(user, permissions);
}

export async function loginUser({ email, password }, context) {
  const user = await User.findOne({ email }).select('+passwordHash +refreshTokenHash');

  if (!user) {
    await recordAuditEvent({
      action: AUDIT_ACTION.FAILED_LOGIN,
      resourceType: 'User',
      metadata: { email },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      result: AUDIT_RESULT.FAILURE,
    });
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (user.isLocked()) {
    await SecurityEvent.create({
      eventType: SECURITY_EVENT_TYPE.SUSPICIOUS_ACTIVITY,
      severity: SECURITY_EVENT_SEVERITY.MEDIUM,
      userId: user._id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      description: `Login attempt on temporarily locked account: ${user.email}`,
    });
    throw ApiError.forbidden('Account is temporarily locked due to repeated failed login attempts');
  }

  if (user.status !== USER_STATUS.ACTIVE) {
    throw ApiError.forbidden('Account is not active');
  }

  const passwordMatches = await user.comparePassword(password);
  if (!passwordMatches) {
    user.failedLoginAttempts += 1;
    let locked = false;
    if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      user.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
      locked = true;
    }
    await user.save();

    if (locked) {
      const description = `Account locked after ${MAX_FAILED_ATTEMPTS} consecutive failed login attempts: ${user.email}`;
      await SecurityEvent.create({
        eventType: SECURITY_EVENT_TYPE.SUSPICIOUS_ACTIVITY,
        severity: SECURITY_EVENT_SEVERITY.HIGH,
        userId: user._id,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        description,
      });
      await notifyAdmins({
        type: NOTIFICATION_TYPE.SECURITY_ALERT,
        title: 'Account locked out',
        message: description,
        relatedResourceType: 'User',
        relatedResourceId: user._id,
      });
    }

    await recordAuditEvent({
      userId: user._id,
      action: AUDIT_ACTION.FAILED_LOGIN,
      resourceType: 'User',
      resourceId: user._id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      metadata: { email },
      result: AUDIT_RESULT.FAILURE,
    });

    throw ApiError.unauthorized('Invalid email or password');
  }

  user.failedLoginAttempts = 0;
  user.lockedUntil = undefined;
  user.lastLoginAt = new Date();
  user.lastLoginIp = context.ipAddress;

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  await recordAuditEvent({
    userId: user._id,
    action: AUDIT_ACTION.LOGIN,
    resourceType: 'User',
    resourceId: user._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    result: AUDIT_RESULT.SUCCESS,
  });

  const permissions = await getEffectivePermissions(user);
  return { user: toPublicUser(user, permissions), accessToken, refreshToken };
}

export async function refreshSession(refreshToken, context) {
  if (!refreshToken) {
    throw ApiError.unauthorized('Refresh token missing');
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || user.status !== USER_STATUS.ACTIVE) {
    throw ApiError.unauthorized('Invalid session');
  }

  const providedHash = hashToken(refreshToken);
  if (!user.refreshTokenHash || user.refreshTokenHash !== providedHash) {
    // Token reuse after rotation, or a revoked session — treat as suspicious.
    const reuseDescription = `Refresh token reuse or mismatch detected for ${user.email}`;
    await SecurityEvent.create({
      eventType: SECURITY_EVENT_TYPE.SUSPICIOUS_ACTIVITY,
      severity: SECURITY_EVENT_SEVERITY.HIGH,
      userId: user._id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      description: reuseDescription,
    });
    await notifyAdmins({
      type: NOTIFICATION_TYPE.SECURITY_ALERT,
      title: 'Possible session hijack attempt',
      message: reuseDescription,
      relatedResourceType: 'User',
      relatedResourceId: user._id,
    });
    user.refreshTokenHash = undefined;
    await user.save();
    throw ApiError.unauthorized('Session invalidated, please log in again');
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(newRefreshToken);
  await user.save();

  const permissions = await getEffectivePermissions(user);
  return { user: toPublicUser(user, permissions), accessToken: newAccessToken, refreshToken: newRefreshToken };
}

export async function logoutUser(refreshToken, context) {
  if (!refreshToken) return;
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    return;
  }

  const user = await User.findById(payload.sub);
  if (!user) return;

  user.refreshTokenHash = undefined;
  await user.save();

  await recordAuditEvent({
    userId: user._id,
    action: AUDIT_ACTION.LOGOUT,
    resourceType: 'User',
    resourceId: user._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    result: AUDIT_RESULT.SUCCESS,
  });
}

export async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  const permissions = await getEffectivePermissions(user);
  return toPublicUser(user, permissions);
}

export async function requestPasswordReset(email, context) {
  const user = await User.findOne({ email });

  // Respond identically whether or not the account exists, so the endpoint
  // can't be used to enumerate registered email addresses.
  if (!user) {
    logger.info(`Password reset requested for unregistered email: ${email}`);
    return { devResetToken: null, devResetLink: null };
  }

  const resetToken = generateRandomToken(32);
  user.passwordResetTokenHash = hashToken(resetToken);
  user.passwordResetExpires = new Date(Date.now() + PASSWORD_RESET_EXPIRY_MS);
  await user.save();

  await recordAuditEvent({
    userId: user._id,
    action: AUDIT_ACTION.USER_UPDATED,
    resourceType: 'User',
    resourceId: user._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { reason: 'password_reset_requested' },
    result: AUDIT_RESULT.SUCCESS,
  });

  // DEV-ONLY STUB: no email provider is wired up yet. The reset link is
  // returned in the API response (non-production only) and logged here
  // instead of being emailed. Replace with a real transactional email
  // service before this goes anywhere near production.
  const resetLink = `${env.frontendUrl}/reset-password?token=${resetToken}`;
  logger.warn(`[DEV-ONLY] Password reset link for ${email}: ${resetLink}`);

  return { devResetToken: resetToken, devResetLink: resetLink };
}

export async function resetPassword(token, newPassword, context) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires');

  if (!user) {
    throw ApiError.badRequest('Reset token is invalid or has expired');
  }

  user.password = newPassword;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokenHash = undefined;
  user.failedLoginAttempts = 0;
  user.lockedUntil = undefined;
  await user.save();

  await recordAuditEvent({
    userId: user._id,
    action: AUDIT_ACTION.USER_UPDATED,
    resourceType: 'User',
    resourceId: user._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { reason: 'password_reset_completed' },
    result: AUDIT_RESULT.SUCCESS,
  });
}
