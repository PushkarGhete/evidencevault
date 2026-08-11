import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { getEffectivePermissions } from './permissionService.js';
import { recordAuditEvent } from './auditService.js';
import { notifyUser } from './notificationService.js';
import SecurityEvent from '../models/SecurityEvent.js';
import {
  ROLES,
  USER_STATUS,
  AUDIT_ACTION,
  AUDIT_RESULT,
  SECURITY_EVENT_TYPE,
  SECURITY_EVENT_SEVERITY,
  NOTIFICATION_TYPE,
} from '../utils/constants.js';

function toPublicUser(user, permissions) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    organization: user.organization ?? null,
    additionalPermissions: user.additionalPermissions ?? [],
    revokedPermissions: user.revokedPermissions ?? [],
    permissions,
    lastLoginAt: user.lastLoginAt ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function toPublicUserWithPermissions(user) {
  const permissions = await getEffectivePermissions(user);
  return toPublicUser(user, permissions);
}

async function findUserOrThrow(id) {
  const user = await User.findById(id);
  if (!user) throw ApiError.notFound('User not found');
  return user;
}

async function countActiveSuperAdmins(excludeUserId = null) {
  const query = { role: ROLES.SUPER_ADMIN, status: USER_STATUS.ACTIVE };
  if (excludeUserId) query._id = { $ne: excludeUserId };
  return User.countDocuments(query);
}

// Lightweight, low-privilege listing used by case-assignment UI (e.g. "add
// investigator" pickers). Deliberately does not require USER_EDIT — anyone
// who can create/edit cases needs to see who's assignable.
export async function listAssignableUsers() {
  const assignableRoles = [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.INVESTIGATOR, ROLES.EVIDENCE_CUSTODIAN];
  const users = await User.find({ role: { $in: assignableRoles }, status: USER_STATUS.ACTIVE })
    .select('name email role')
    .sort({ name: 1 });
  return users.map((u) => ({ id: u._id, name: u.name, email: u.email, role: u.role }));
}

export async function listUsers({ page, limit, role, status, search }) {
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const skip = (page - 1) * limit;
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  const items = await Promise.all(users.map((user) => toPublicUserWithPermissions(user)));

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getUserById(id) {
  const user = await findUserOrThrow(id);
  return toPublicUserWithPermissions(user);
}

export async function createUser({ name, email, password, role, organization, status }, actor, context) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  if (role === ROLES.SUPER_ADMIN && actor.role !== ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden('Only a Super Admin can create another Super Admin account');
  }

  const user = new User({ name, email, role, organization, status: status ?? USER_STATUS.ACTIVE });
  user.password = password;
  await user.save();

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.USER_CREATED,
    resourceType: 'User',
    resourceId: user._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { email: user.email, role: user.role, via: 'admin-created' },
    result: AUDIT_RESULT.SUCCESS,
  });

  return toPublicUserWithPermissions(user);
}

export async function updateUser(id, { name, organization }) {
  const user = await findUserOrThrow(id);
  if (name !== undefined) user.name = name;
  if (organization !== undefined) user.organization = organization;
  await user.save();
  return toPublicUserWithPermissions(user);
}

export async function updateUserRole(id, newRole, actor, context) {
  const user = await findUserOrThrow(id);

  if (String(user._id) === String(actor._id)) {
    throw ApiError.forbidden('You cannot change your own role');
  }

  if ((newRole === ROLES.SUPER_ADMIN || user.role === ROLES.SUPER_ADMIN) && actor.role !== ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden('Only a Super Admin can assign or change the Super Admin role');
  }

  if (user.role === ROLES.SUPER_ADMIN && newRole !== ROLES.SUPER_ADMIN) {
    const remaining = await countActiveSuperAdmins(user._id);
    if (remaining === 0) {
      throw ApiError.badRequest('Cannot remove the last remaining Super Admin');
    }
  }

  const previousRole = user.role;
  user.role = newRole;
  await user.save();

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.USER_UPDATED,
    resourceType: 'User',
    resourceId: user._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { field: 'role', from: previousRole, to: newRole, targetEmail: user.email },
    result: AUDIT_RESULT.SUCCESS,
  });

  await notifyUser(user._id, {
    type: NOTIFICATION_TYPE.PERMISSION_CHANGE,
    title: 'Your role has changed',
    message: `Your account role was changed from ${previousRole} to ${newRole} by ${actor.email}.`,
    relatedResourceType: 'User',
    relatedResourceId: user._id,
  });

  return toPublicUserWithPermissions(user);
}

export async function updateUserStatus(id, newStatus, actor, context) {
  const user = await findUserOrThrow(id);

  if (String(user._id) === String(actor._id)) {
    throw ApiError.forbidden('You cannot change your own account status');
  }

  if (user.role === ROLES.SUPER_ADMIN && newStatus !== USER_STATUS.ACTIVE) {
    const remaining = await countActiveSuperAdmins(user._id);
    if (remaining === 0) {
      throw ApiError.badRequest('Cannot deactivate the last remaining active Super Admin');
    }
  }

  const previousStatus = user.status;
  user.status = newStatus;
  if (newStatus === USER_STATUS.ACTIVE) {
    user.failedLoginAttempts = 0;
    user.lockedUntil = undefined;
  }
  await user.save();

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.USER_UPDATED,
    resourceType: 'User',
    resourceId: user._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { field: 'status', from: previousStatus, to: newStatus, targetEmail: user.email },
    result: AUDIT_RESULT.SUCCESS,
  });

  if (newStatus === USER_STATUS.SUSPENDED) {
    await SecurityEvent.create({
      eventType: SECURITY_EVENT_TYPE.PERMISSION_CHANGE,
      severity: SECURITY_EVENT_SEVERITY.MEDIUM,
      userId: user._id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      description: `Account suspended by ${actor.email}: ${user.email}`,
    });
  }

  return toPublicUserWithPermissions(user);
}

export async function updateUserPermissions(id, { additionalPermissions, revokedPermissions }, actor, context) {
  const user = await findUserOrThrow(id);

  if (String(user._id) === String(actor._id)) {
    throw ApiError.forbidden('You cannot change your own permission overrides');
  }

  user.additionalPermissions = additionalPermissions;
  user.revokedPermissions = revokedPermissions;
  await user.save();

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.PERMISSION_CHANGED,
    resourceType: 'User',
    resourceId: user._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { targetEmail: user.email, additionalPermissions, revokedPermissions },
    result: AUDIT_RESULT.SUCCESS,
  });

  await SecurityEvent.create({
    eventType: SECURITY_EVENT_TYPE.PERMISSION_CHANGE,
    severity: SECURITY_EVENT_SEVERITY.LOW,
    userId: user._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    description: `Permission overrides changed for ${user.email} by ${actor.email}`,
  });

  await notifyUser(user._id, {
    type: NOTIFICATION_TYPE.PERMISSION_CHANGE,
    title: 'Your permissions have changed',
    message: `Your account's permission overrides were updated by ${actor.email}.`,
    relatedResourceType: 'User',
    relatedResourceId: user._id,
  });

  return toPublicUserWithPermissions(user);
}

export async function deleteUser(id, actor, context) {
  const user = await findUserOrThrow(id);

  if (String(user._id) === String(actor._id)) {
    throw ApiError.forbidden('You cannot delete your own account');
  }

  if (user.role === ROLES.SUPER_ADMIN) {
    const remaining = await countActiveSuperAdmins(user._id);
    if (remaining === 0) {
      throw ApiError.badRequest('Cannot delete the last remaining Super Admin');
    }
  }

  await user.deleteOne();

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.USER_UPDATED,
    resourceType: 'User',
    resourceId: user._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { field: 'deleted', targetEmail: user.email },
    result: AUDIT_RESULT.SUCCESS,
  });
}
