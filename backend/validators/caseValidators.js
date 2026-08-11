import { z } from 'zod';
import { ALL_CASE_STATUSES, ALL_CASE_PRIORITIES } from '../utils/constants.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const createCaseSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(200),
  description: z.string().trim().max(5000).optional(),
  caseType: z.string().trim().min(1, 'Case type is required').max(100),
  priority: z.enum(ALL_CASE_PRIORITIES).optional(),
  assignedInvestigators: z.array(objectId).optional().default([]),
});

export const updateCaseSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(200).optional(),
  description: z.string().trim().max(5000).optional(),
  caseType: z.string().trim().min(1, 'Case type is required').max(100).optional(),
  priority: z.enum(ALL_CASE_PRIORITIES).optional(),
});

export const updateCaseStatusSchema = z.object({
  status: z.enum(ALL_CASE_STATUSES),
});

export const updateCaseInvestigatorsSchema = z.object({
  assignedInvestigators: z.array(objectId),
});

export const listCasesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  status: z.enum(ALL_CASE_STATUSES).optional(),
  priority: z.enum(ALL_CASE_PRIORITIES).optional(),
  caseType: z.string().trim().max(100).optional(),
  search: z.string().trim().max(200).optional(),
  assignedTo: objectId.optional(),
});

export const caseIdParamSchema = z.object({
  id: objectId,
});
