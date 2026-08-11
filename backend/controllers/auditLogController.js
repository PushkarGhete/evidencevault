import * as auditLogService from '../services/auditLogService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listAuditLogs = asyncHandler(async (req, res) => {
  const result = await auditLogService.listAuditLogs(req.query);
  res.json({ success: true, data: result.items, pagination: result.pagination });
});

export const getChainIntegrity = asyncHandler(async (req, res) => {
  const result = await auditLogService.getChainIntegrity();
  res.json({ success: true, data: result });
});

export const getCaseAuditLogs = asyncHandler(async (req, res) => {
  const result = await auditLogService.getCaseAuditLogs(req.user, req.params.id, req.query);
  res.json({ success: true, data: result.items, pagination: result.pagination });
});
