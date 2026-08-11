import * as evidenceService from '../services/evidenceService.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';

function getContext(req) {
  return { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
}

export const listEvidence = asyncHandler(async (req, res) => {
  const result = await evidenceService.listEvidence(req.user, req.query);
  res.json({ success: true, data: result.items, pagination: result.pagination });
});

export const getEvidence = asyncHandler(async (req, res) => {
  const evidence = await evidenceService.getEvidenceById(req.user, req.params.id);
  res.json({ success: true, data: evidence });
});

export const uploadEvidence = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('An evidence file is required (field name "file")');
  }
  const { caseId, ...metadata } = req.body;
  const evidence = await evidenceService.uploadEvidence({ file: req.file, metadata, caseId }, req.user, getContext(req));
  res.status(201).json({ success: true, data: evidence });
});

export const downloadEvidence = asyncHandler(async (req, res) => {
  const { buffer, fileName, mimeType } = await evidenceService.downloadEvidence(req.user, req.params.id, getContext(req));
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
  res.setHeader('Content-Length', buffer.length);
  res.send(buffer);
});

export const verifyEvidence = asyncHandler(async (req, res) => {
  const result = await evidenceService.verifyEvidence(req.user, req.params.id, getContext(req));
  res.json({ success: true, data: result });
});

export const transferCustody = asyncHandler(async (req, res) => {
  const evidence = await evidenceService.transferCustody(req.user, req.params.id, req.body, getContext(req));
  res.json({ success: true, data: evidence });
});

export const getEvidenceCustodyEvents = asyncHandler(async (req, res) => {
  const events = await evidenceService.getEvidenceCustodyEvents(req.user, req.params.id);
  res.json({ success: true, data: events });
});
