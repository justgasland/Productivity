import client from './client';

export const login = (email, password) => client.post('/auth/login', { email, password }).then((r) => r.data);
export const register = (payload) => client.post('/auth/register', payload).then((r) => r.data);
export const fetchMe = () => client.get('/auth/me').then((r) => r.data.user);

export const listNotifications = () => client.get('/notifications').then((r) => r.data.notifications);
export const markNotificationRead = (id) => client.patch(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => client.patch('/notifications/read-all');

export const listUsers = () => client.get('/users').then((r) => r.data.users);
export const listDepartmentMembers = () => client.get('/users/department').then((r) => r.data.users);
export const updateUserRole = (id, role) => client.patch(`/users/${id}/role`, { role }).then((r) => r.data.user);
export const setUserActive = (id, isActive) =>
  client.patch(`/users/${id}/active`, { isActive }).then((r) => r.data.user);
