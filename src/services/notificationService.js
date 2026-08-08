// src/services/notificationService.js
// PURPOSE: API calls for the admin notification panel

import API from '../api/axiosInstance';

// Get all notifications + unread count
export const getNotifications = async () => {
  const { data } = await API.get('/notifications');
  return data.data; // { notifications: [], unreadCount: number }
};

// Mark a single notification as read
export const markNotificationRead = async (id) => {
  const { data } = await API.put(`/notifications/${id}/read`);
  return data;
};

// Mark all notifications as read
export const markAllNotificationsRead = async () => {
  const { data } = await API.put('/notifications/read-all');
  return data;
};

// Delete a single notification
export const deleteNotification = async (id) => {
  const { data } = await API.delete(`/notifications/${id}`);
  return data;
};
