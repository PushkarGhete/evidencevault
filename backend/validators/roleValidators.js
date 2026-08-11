import { z } from 'zod';
import { ALL_ROLES, ALL_PERMISSIONS } from '../utils/constants.js';

export const roleNameParamSchema = z.object({
  name: z.enum(ALL_ROLES),
});

export const updateRolePermissionsSchema = z.object({
  permissions: z.array(z.enum(ALL_PERMISSIONS)),
  description: z.string().trim().max(500).optional(),
});
