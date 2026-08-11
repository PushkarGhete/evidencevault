import api from './api';

export async function fetchSecurityEvents(params) {
  const res = await api.get('/security-events', { params });
  return res.data;
}

export async function fetchSecurityDashboard() {
  const res = await api.get('/security-events/dashboard');
  return res.data.data;
}

export async function resolveSecurityEvent(id, notes) {
  const res = await api.patch(`/security-events/${id}/resolve`, { notes });
  return res.data.data;
}
