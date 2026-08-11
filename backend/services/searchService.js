import Case from '../models/Case.js';
import Evidence from '../models/Evidence.js';
import User from '../models/User.js';
import { getCaseScopeFilter } from './caseService.js';
import { ALL_CASE_STATUSES, ALL_EVIDENCE_STATUSES, ALL_EVIDENCE_TYPES } from '../utils/constants.js';

const USER_SUMMARY_FIELDS = 'name email role';

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toCaseSummary(c) {
  return {
    resultType: 'case',
    id: c._id,
    caseId: c.caseId,
    title: c.title,
    caseType: c.caseType,
    status: c.status,
    priority: c.priority,
    createdBy: c.createdBy ? { id: c.createdBy._id, name: c.createdBy.name } : null,
    assignedInvestigators: (c.assignedInvestigators ?? []).map((u) => ({ id: u._id, name: u.name })),
    createdAt: c.createdAt,
  };
}

function toEvidenceSummary(e) {
  return {
    resultType: 'evidence',
    id: e._id,
    evidenceId: e.evidenceId,
    caseId: e.caseId?._id ?? e.caseId,
    case: e.caseId?.caseId ? { id: e.caseId._id, caseId: e.caseId.caseId, title: e.caseId.title } : null,
    originalFileName: e.originalFileName,
    fileType: e.fileType,
    status: e.status,
    sha256Hash: e.sha256Hash,
    currentCustodian: e.currentCustodian ? { id: e.currentCustodian._id, name: e.currentCustodian.name } : null,
    uploadedBy: e.uploadedBy ? { id: e.uploadedBy._id, name: e.uploadedBy.name } : null,
    createdAt: e.createdAt,
  };
}

/**
 * Unified search across Cases and Evidence in one query string, matching the
 * spec's field list: evidence ID, case ID, filename, hash, investigator,
 * custodian, type, status, date range.
 *
 * Every result still passes through the same case-level access scoping used
 * everywhere else (`getCaseScopeFilter` from Phase 7) — search can never
 * surface a case or evidence item the requester couldn't otherwise see.
 */
export async function globalSearch(actor, { q, resultType, status, fileType, dateFrom, dateTo, limit }) {
  const trimmedQuery = q?.trim();
  const regex = trimmedQuery ? new RegExp(escapeRegex(trimmedQuery), 'i') : null;

  // A query might be a person's name/email (searching by "investigator" or
  // "custodian") rather than a case/evidence field — resolve that once and
  // reuse it in both sub-queries.
  let matchingUserIds = [];
  if (regex) {
    const users = await User.find({ $or: [{ name: regex }, { email: regex }] }).select('_id');
    matchingUserIds = users.map((u) => u._id);
  }

  const dateFilter = {};
  if (dateFrom) dateFilter.$gte = dateFrom;
  if (dateTo) dateFilter.$lte = dateTo;

  const results = { cases: [], evidence: [] };

  if (!resultType || resultType === 'case') {
    const caseFilter = { ...getCaseScopeFilter(actor) };
    if (regex) {
      const or = [{ caseId: regex }, { title: regex }, { caseType: regex }];
      if (matchingUserIds.length > 0) {
        or.push({ assignedInvestigators: { $in: matchingUserIds } }, { createdBy: { $in: matchingUserIds } });
      }
      caseFilter.$and = [...(caseFilter.$and ?? []), { $or: or }];
    }
    if (status && ALL_CASE_STATUSES.includes(status)) caseFilter.status = status;
    if (Object.keys(dateFilter).length > 0) caseFilter.createdAt = dateFilter;

    const cases = await Case.find(caseFilter)
      .populate('createdBy', USER_SUMMARY_FIELDS)
      .populate('assignedInvestigators', USER_SUMMARY_FIELDS)
      .sort({ createdAt: -1 })
      .limit(limit);
    results.cases = cases.map(toCaseSummary);
  }

  if (!resultType || resultType === 'evidence') {
    const accessibleCases = await Case.find(getCaseScopeFilter(actor)).select('_id');
    const evidenceFilter = { caseId: { $in: accessibleCases.map((c) => c._id) } };
    if (regex) {
      const or = [{ evidenceId: regex }, { originalFileName: regex }, { sha256Hash: regex }];
      if (matchingUserIds.length > 0) {
        or.push({ currentCustodian: { $in: matchingUserIds } }, { uploadedBy: { $in: matchingUserIds } });
      }
      evidenceFilter.$and = [...(evidenceFilter.$and ?? []), { $or: or }];
    }
    if (status && ALL_EVIDENCE_STATUSES.includes(status)) evidenceFilter.status = status;
    if (fileType && ALL_EVIDENCE_TYPES.includes(fileType)) evidenceFilter.fileType = fileType;
    if (Object.keys(dateFilter).length > 0) evidenceFilter.createdAt = dateFilter;

    const evidence = await Evidence.find(evidenceFilter)
      .populate('currentCustodian', USER_SUMMARY_FIELDS)
      .populate('uploadedBy', USER_SUMMARY_FIELDS)
      .populate('caseId', 'caseId title')
      .sort({ createdAt: -1 })
      .limit(limit);
    results.evidence = evidence.map(toEvidenceSummary);
  }

  return results;
}
