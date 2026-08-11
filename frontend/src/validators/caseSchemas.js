import { z } from 'zod';
import { ALL_CASE_PRIORITIES } from '../utils/rbacConstants';

export const createCaseSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters'),
  description: z.string().trim().optional(),
  caseType: z.string().trim().min(1, 'Case type is required'),
  priority: z.enum(ALL_CASE_PRIORITIES).optional(),
  assignedInvestigators: z.array(z.string()).optional().default([]),
});

export const editCaseSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters'),
  description: z.string().trim().optional(),
  caseType: z.string().trim().min(1, 'Case type is required'),
  priority: z.enum(ALL_CASE_PRIORITIES),
});
