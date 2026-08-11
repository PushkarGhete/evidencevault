import { z } from 'zod';
import { ALL_ROLES } from '../utils/rbacConstants';

// Mirrors backend/validators/userValidators.js for fast client-side feedback.
// The backend re-validates everything — this is UX only.
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .regex(/[a-z]/, 'Include a lowercase letter')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/[0-9]/, 'Include a number');

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Enter a valid email address'),
  password: passwordSchema,
  role: z.enum(ALL_ROLES),
  organization: z.string().trim().optional(),
});

export const editUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  organization: z.string().trim().optional(),
});
