import { z } from 'zod';
import { ALL_REPORT_FORMATS } from '../utils/constants.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const generateReportSchema = z.object({
  format: z.enum(ALL_REPORT_FORMATS),
  title: z.string().trim().min(2).max(300).optional(),
});

export const reportIdParamSchema = z.object({
  id: objectId,
});
