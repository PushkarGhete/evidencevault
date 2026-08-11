import api from './api';

export async function fetchCases(params) {
  const res = await api.get('/cases', { params });
  return res.data;
}

export async function fetchCase(id) {
  const res = await api.get(`/cases/${id}`);
  return res.data.data;
}

export async function createCase(payload) {
  const res = await api.post('/cases', payload);
  return res.data.data;
}

export async function updateCase(id, payload) {
  const res = await api.patch(`/cases/${id}`, payload);
  return res.data.data;
}

export async function updateCaseStatus(id, status) {
  const res = await api.patch(`/cases/${id}/status`, { status });
  return res.data.data;
}

export async function updateCaseInvestigators(id, assignedInvestigators) {
  const res = await api.patch(`/cases/${id}/investigators`, { assignedInvestigators });
  return res.data.data;
}

export async function deleteCase(id) {
  const res = await api.delete(`/cases/${id}`);
  return res.data;
}

export async function fetchAssignableUsers() {
  const res = await api.get('/users/assignable');
  return res.data.data;
}

export async function fetchCaseCustodyEvents(id) {
  const res = await api.get(`/cases/${id}/custody-events`);
  return res.data.data;
}
