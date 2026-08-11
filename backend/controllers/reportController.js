import * as reportService from '../services/reportService.js';
import asyncHandler from '../utils/asyncHandler.js';

function getContext(req) {
  return { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
}

export const generateReport = asyncHandler(async (req, res) => {
  const report = await reportService.generateReport(req.user, req.params.id, req.body, getContext(req));
  res.status(201).json({ success: true, data: report });
});

export const listReports = asyncHandler(async (req, res) => {
  const reports = await reportService.listReports(req.user, req.params.id);
  res.json({ success: true, data: reports });
});

export const downloadReport = asyncHandler(async (req, res) => {
  const { buffer, filename, mimeType } = await reportService.downloadReport(req.user, req.params.id);
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
  res.setHeader('Content-Length', buffer.length);
  res.send(buffer);
});
