import { z } from 'zod';
import { ALL_AUDIT_ACTIONS, AUDIT_RESULT } from '../utils/constants.js';
import { endOfDayDateTo } from '../utils/dateRangeSchema.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const listAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
  userId: objectId.optional(),
  action: z.enum(ALL_AUDIT_ACTIONS).optional(),
  resourceType: z.string().trim().max(50).optional(),
  result: z.enum(Object.values(AUDIT_RESULT)).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: endOfDayDateTo,
});

export const caseAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
});
