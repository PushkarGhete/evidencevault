import * as securityEventService from '../services/securityEventService.js';
import asyncHandler from '../utils/asyncHandler.js';

function getContext(req) {
  return { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
}

export const listSecurityEvents = asyncHandler(async (req, res) => {
  const result = await securityEventService.listSecurityEvents(req.query);
  res.json({ success: true, data: result.items, pagination: result.pagination });
});

export const resolveSecurityEvent = asyncHandler(async (req, res) => {
  const event = await securityEventService.resolveSecurityEvent(req.user, req.params.id, req.body, getContext(req));
  res.json({ success: true, data: event });
});

export const getSecurityDashboard = asyncHandler(async (req, res) => {
  const dashboard = await securityEventService.getSecurityDashboard();
  res.json({ success: true, data: dashboard });
});
