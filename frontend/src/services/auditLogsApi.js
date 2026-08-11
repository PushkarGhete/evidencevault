import api from './api';

export async function fetchAuditLogs(params) {
  const res = await api.get('/audit-logs', { params });
  return res.data;
}

export async function fetchChainIntegrity() {
  const res = await api.get('/audit-logs/verify-chain');
  return res.data.data;
}

export async function fetchCaseAuditLogs(caseId, params) {
  const res = await api.get(`/cases/${caseId}/audit-logs`, { params });
  return res.data;
}
