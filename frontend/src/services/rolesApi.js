import api from './api';

export async function fetchRoles() {
  const res = await api.get('/roles');
  return res.data.data;
}

export async function fetchRole(name) {
  const res = await api.get(`/roles/${encodeURIComponent(name)}`);
  return res.data.data;
}

export async function updateRolePermissions(name, { permissions, description }) {
  const res = await api.patch(`/roles/${encodeURIComponent(name)}/permissions`, { permissions, description });
  return res.data.data;
}
