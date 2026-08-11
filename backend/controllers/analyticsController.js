import * as analyticsService from '../services/analyticsService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getOperationsDashboard = asyncHandler(async (req, res) => {
  const data = await analyticsService.getOperationsDashboard(req.user);
  res.json({ success: true, data });
});

export const getInvestigationDashboard = asyncHandler(async (req, res) => {
  const data = await analyticsService.getInvestigationDashboard(req.user);
  res.json({ success: true, data });
});

export const getEvidenceDashboard = asyncHandler(async (req, res) => {
  const data = await analyticsService.getEvidenceDashboard(req.user, req.query);
  res.json({ success: true, data });
});

export const getAnalyticsDashboard = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAnalyticsDashboard(req.user, req.query);
  res.json({ success: true, data });
});
