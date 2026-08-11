import { z } from 'zod';
import { ALL_SECURITY_EVENT_TYPES, ALL_SECURITY_EVENT_SEVERITIES } from '../utils/constants.js';
import { endOfDayDateTo } from '../utils/dateRangeSchema.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const listSecurityEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
  eventType: z.enum(ALL_SECURITY_EVENT_TYPES).optional(),
  severity: z.enum(ALL_SECURITY_EVENT_SEVERITIES).optional(),
  resolved: z.enum(['true', 'false']).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: endOfDayDateTo,
});

export const securityEventIdParamSchema = z.object({
  id: objectId,
});

export const resolveSecurityEventSchema = z.object({
  notes: z.string().trim().max(1000).optional(),
});
