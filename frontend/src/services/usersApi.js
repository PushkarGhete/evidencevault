import api from './api';

export async function fetchUsers(params) {
  const res = await api.get('/users', { params });
  return res.data;
}

export async function fetchUser(id) {
  const res = await api.get(`/users/${id}`);
  return res.data.data;
}

export async function createUser(payload) {
  const res = await api.post('/users', payload);
  return res.data.data;
}

export async function updateUser(id, payload) {
  const res = await api.patch(`/users/${id}`, payload);
  return res.data.data;
}

export async function updateUserRole(id, role) {
  const res = await api.patch(`/users/${id}/role`, { role });
  return res.data.data;
}

export async function updateUserStatus(id, status) {
  const res = await api.patch(`/users/${id}/status`, { status });
  return res.data.data;
}

export async function updateUserPermissions(id, { additionalPermissions, revokedPermissions }) {
  const res = await api.patch(`/users/${id}/permissions`, { additionalPermissions, revokedPermissions });
  return res.data.data;
}

export async function deleteUser(id) {
  const res = await api.delete(`/users/${id}`);
  return res.data;
}
