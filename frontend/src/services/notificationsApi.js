import api from './api';

export async function fetchNotifications(params) {
  const res = await api.get('/notifications', { params });
  return res.data;
}

export async function fetchUnreadCount() {
  const res = await api.get('/notifications/unread-count');
  return res.data.data.count;
}

export async function markNotificationAsRead(id) {
  const res = await api.patch(`/notifications/${id}/read`);
  return res.data.data;
}

export async function markAllNotificationsAsRead() {
  const res = await api.patch('/notifications/read-all');
  return res.data;
}
