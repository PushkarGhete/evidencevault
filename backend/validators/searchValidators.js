import { z } from 'zod';
import { endOfDayDateTo } from '../utils/dateRangeSchema.js';

export const globalSearchQuerySchema = z.object({
  q: z.string().trim().max(200).optional().default(''),
  resultType: z.enum(['case', 'evidence']).optional(),
  status: z.string().trim().max(50).optional(),
  fileType: z.string().trim().max(50).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: endOfDayDateTo,
  limit: z.coerce.number().int().min(1).max(50).optional().default(15),
});
