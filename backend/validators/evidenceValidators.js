import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const uploadEvidenceSchema = z.object({
  caseId: objectId,
  source: z.string().trim().max(300).optional(),
  collectionDate: z.coerce.date().optional(),
  collectionLocation: z.string().trim().max(300).optional(),
  deviceInformation: z.string().trim().max(500).optional(),
  description: z.string().trim().max(2000).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const listEvidenceQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  caseId: objectId.optional(),
  search: z.string().trim().max(200).optional(),
});

export const evidenceIdParamSchema = z.object({
  id: objectId,
});

export const transferCustodySchema = z.object({
  toUserId: objectId,
  reason: z.string().trim().min(3, 'A reason is required for every custody transfer').max(1000),
});
