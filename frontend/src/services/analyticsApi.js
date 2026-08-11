import api from './api';

export async function fetchOperationsDashboard() {
  const res = await api.get('/analytics/operations');
  return res.data.data;
}

export async function fetchInvestigationDashboard() {
  const res = await api.get('/analytics/investigation');
  return res.data.data;
}

export async function fetchEvidenceDashboard(params) {
  const res = await api.get('/analytics/evidence', { params });
  return res.data.data;
}

export async function fetchAnalyticsDashboard(params) {
  const res = await api.get('/analytics/trends', { params });
  return res.data.data;
}
