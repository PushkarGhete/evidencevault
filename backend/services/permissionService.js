import Role from '../models/Role.js';
import { DEFAULT_ROLE_PERMISSIONS } from '../utils/constants.js';

/**
 * Computes a user's effective permission set:
 * roleDefaults (from the `roles` collection, falling back to hardcoded
 * defaults if the role document is missing) + user.additionalPermissions
 * - user.revokedPermissions.
 *
 * This is the single function all authorization checks must go through —
 * never inline a role or permission check anywhere else.
 */
export async function getEffectivePermissions(user) {
  const roleDoc = await Role.findOne({ name: user.role }).lean();
  const basePermissions = roleDoc?.permissions ?? DEFAULT_ROLE_PERMISSIONS[user.role] ?? [];
  const additional = user.additionalPermissions ?? [];
  const revoked = new Set(user.revokedPermissions ?? []);

  const effective = new Set([...basePermissions, ...additional]);
  for (const permission of revoked) {
    effective.delete(permission);
  }
  return Array.from(effective);
}

export async function userHasPermission(user, permission) {
  const permissions = await getEffectivePermissions(user);
  return permissions.includes(permission);
}
