import * as caseService from '../services/caseService.js';
import * as auditLogService from '../services/auditLogService.js';
import asyncHandler from '../utils/asyncHandler.js';

function getContext(req) {
  return { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
}

export const listCases = asyncHandler(async (req, res) => {
  const result = await caseService.listCases(req.user, req.query);
  res.json({ success: true, data: result.items, pagination: result.pagination });
});

export const getCase = asyncHandler(async (req, res) => {
  const caseItem = await caseService.getCaseById(req.user, req.params.id);
  res.json({ success: true, data: caseItem });
});

export const createCase = asyncHandler(async (req, res) => {
  const caseItem = await caseService.createCase(req.body, req.user, getContext(req));
  res.status(201).json({ success: true, data: caseItem });
});

export const updateCase = asyncHandler(async (req, res) => {
  const caseItem = await caseService.updateCase(req.user, req.params.id, req.body, getContext(req));
  res.json({ success: true, data: caseItem });
});

export const updateCaseStatus = asyncHandler(async (req, res) => {
  const caseItem = await caseService.updateCaseStatus(req.user, req.params.id, req.body.status, getContext(req));
  res.json({ success: true, data: caseItem });
});

export const updateCaseInvestigators = asyncHandler(async (req, res) => {
  const caseItem = await caseService.updateCaseInvestigators(
    req.user,
    req.params.id,
    req.body.assignedInvestigators,
    getContext(req)
  );
  res.json({ success: true, data: caseItem });
});

export const deleteCase = asyncHandler(async (req, res) => {
  await caseService.deleteCase(req.user, req.params.id, getContext(req));
  res.json({ success: true, message: 'Case deleted successfully' });
});

export const getCaseCustodyEvents = asyncHandler(async (req, res) => {
  const events = await caseService.getCaseCustodyEvents(req.user, req.params.id);
  res.json({ success: true, data: events });
});

export const getCaseAuditLogs = asyncHandler(async (req, res) => {
  const result = await auditLogService.getCaseAuditLogs(req.user, req.params.id, req.query);
  res.json({ success: true, data: result.items, pagination: result.pagination });
});
