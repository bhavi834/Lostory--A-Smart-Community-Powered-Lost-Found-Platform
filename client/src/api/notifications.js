import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, cleanParams } from './client.js';

export const NOTIFICATIONS_KEYS = {
  all: ['notifications'],
  list: (params) => ['notifications', 'list', cleanParams(params)],
  unreadCount: ['notifications', 'unreadCount'],
};

export function useNotifications(params = {}, options = {}) {
  const normalized = cleanParams(params);
  return useQuery({
    queryKey: NOTIFICATIONS_KEYS.list(normalized),
    queryFn: async () => {
      const response = await apiClient.get('/notifications', { params: normalized });
      return response.data;
    },
    ...options,
  });
}

export function useUnreadNotificationCount(enabled = false) {
  return useQuery({
    queryKey: NOTIFICATIONS_KEYS.unreadCount,
    queryFn: async () => {
      const response = await apiClient.get('/notifications', {
        params: { unread: true, page: 1, limit: 1 },
      });
      return response.data?.meta?.unreadCount ?? 0;
    },
    enabled,
    staleTime: 20_000,
    refetchInterval: 45_000,
  });
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId) => {
      const response = await apiClient.patch(`/notifications/${notificationId}/read`);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient.patch('/notifications/read-all');
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
