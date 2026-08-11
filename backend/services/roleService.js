import Role from '../models/Role.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { recordAuditEvent } from './auditService.js';
import { notifyUsers, notifyAdmins } from './notificationService.js';
import SecurityEvent from '../models/SecurityEvent.js';
import {
  ALL_ROLES,
  DEFAULT_ROLE_PERMISSIONS,
  AUDIT_ACTION,
  AUDIT_RESULT,
  SECURITY_EVENT_TYPE,
  SECURITY_EVENT_SEVERITY,
  NOTIFICATION_TYPE,
} from '../utils/constants.js';

/**
 * Ensures every role in ALL_ROLES has a corresponding DB document, falling
 * back to the hardcoded defaults. Lets the roles list stay correct even if
 * `npm run seed` hasn't been re-run since a new role was added to constants.js.
 */
export async function listRoles() {
  const docs = await Role.find().lean();
  const byName = new Map(docs.map((doc) => [doc.name, doc]));

  const [userCounts] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
  ]);
  const countByRole = new Map(userCounts.map((r) => [r._id, r.count]));

  return ALL_ROLES.map((name) => {
    const doc = byName.get(name);
    return {
      name,
      description: doc?.description ?? '',
      permissions: doc?.permissions ?? DEFAULT_ROLE_PERMISSIONS[name] ?? [],
      isSystem: doc?.isSystem ?? true,
      userCount: countByRole.get(name) ?? 0,
      createdAt: doc?.createdAt ?? null,
      updatedAt: doc?.updatedAt ?? null,
    };
  });
}

export async function getRoleByName(name) {
  const doc = await Role.findOne({ name }).lean();
  const userCount = await User.countDocuments({ role: name });
  return {
    name,
    description: doc?.description ?? '',
    permissions: doc?.permissions ?? DEFAULT_ROLE_PERMISSIONS[name] ?? [],
    isSystem: doc?.isSystem ?? true,
    userCount,
    createdAt: doc?.createdAt ?? null,
    updatedAt: doc?.updatedAt ?? null,
  };
}

export async function updateRolePermissions(name, { permissions, description }, actor, context) {
  let role = await Role.findOne({ name });
  if (!role) {
    role = new Role({ name, isSystem: true, permissions: DEFAULT_ROLE_PERMISSIONS[name] ?? [] });
  }

  const previousPermissions = role.permissions ?? [];
  role.permissions = permissions;
  if (description !== undefined) role.description = description;
  await role.save();

  await recordAuditEvent({
    userId: actor._id,
    action: AUDIT_ACTION.PERMISSION_CHANGED,
    resourceType: 'Role',
    resourceId: role._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    metadata: { role: name, from: previousPermissions, to: permissions },
    result: AUDIT_RESULT.SUCCESS,
  });

  await SecurityEvent.create({
    eventType: SECURITY_EVENT_TYPE.PERMISSION_CHANGE,
    severity: SECURITY_EVENT_SEVERITY.HIGH,
    userId: actor._id,
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
    description: `Default permissions for role "${name}" changed by ${actor.email}`,
  });

  const affectedUsers = await User.find({ role: name }).select('_id');
  await notifyUsers(
    affectedUsers.map((u) => u._id).filter((id) => String(id) !== String(actor._id)),
    {
      type: NOTIFICATION_TYPE.PERMISSION_CHANGE,
      title: 'Role permissions updated',
      message: `The default permissions for the ${name} role were changed by ${actor.email}. This may affect what you can access.`,
      relatedResourceType: 'Role',
      relatedResourceId: role._id,
    }
  );
  // Role-wide permission changes are a meaningful platform event — every
  // Super Admin/Org Admin should be aware, not just the ones who did it.
  await notifyAdmins({
    type: NOTIFICATION_TYPE.SECURITY_ALERT,
    title: 'Role permissions changed',
    message: `Default permissions for role "${name}" were changed by ${actor.email}.`,
    relatedResourceType: 'Role',
    relatedResourceId: role._id,
  });

  const userCount = await User.countDocuments({ role: name });
  return {
    name: role.name,
    description: role.description ?? '',
    permissions: role.permissions,
    isSystem: role.isSystem,
    userCount,
    createdAt: role.createdAt,
    updatedAt: role.updatedAt,
  };
}

export function assertRoleExists(name) {
  if (!ALL_ROLES.includes(name)) {
    throw ApiError.notFound('Role not found');
  }
}
