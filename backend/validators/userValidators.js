import { z } from 'zod';
import { ALL_ROLES, ALL_USER_STATUSES, ALL_PERMISSIONS } from '../utils/constants.js';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128)
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: passwordSchema,
  role: z.enum(ALL_ROLES),
  organization: z.string().trim().max(200).optional(),
  status: z.enum(ALL_USER_STATUSES).optional(),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120).optional(),
  organization: z.string().trim().max(200).nullable().optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(ALL_ROLES),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(ALL_USER_STATUSES),
});

export const updateUserPermissionsSchema = z.object({
  additionalPermissions: z.array(z.enum(ALL_PERMISSIONS)).optional().default([]),
  revokedPermissions: z.array(z.enum(ALL_PERMISSIONS)).optional().default([]),
});

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  role: z.enum(ALL_ROLES).optional(),
  status: z.enum(ALL_USER_STATUSES).optional(),
  search: z.string().trim().max(200).optional(),
});

export const userIdParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid user id'),
});
