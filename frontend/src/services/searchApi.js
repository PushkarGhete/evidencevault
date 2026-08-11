import api from './api';

export async function globalSearch(params) {
  const res = await api.get('/search', { params });
  return res.data.data;
}
