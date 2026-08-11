import { z } from 'zod';
import { endOfDayDateTo } from '../utils/dateRangeSchema.js';

export const dashboardQuerySchema = z.object({
  dateFrom: z.coerce.date().optional(),
  dateTo: endOfDayDateTo,
});
