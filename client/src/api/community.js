import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AUTH_QUERY_KEY } from './auth.js';
import { apiClient, cleanParams } from './client.js';

export const COMMUNITY_KEYS = {
  dashboard: ['dashboard'],
  feed: (params) => ['feed', cleanParams(params)],
  profile: (id) => ['users', 'profile', id],
  followers: (id, params) => ['users', 'followers', id, cleanParams(params)],
  following: (id, params) => ['users', 'following', id, cleanParams(params)],
};

export function useDashboard(options = {}) {
  return useQuery({
    queryKey: COMMUNITY_KEYS.dashboard,
    queryFn: async () => {
      const response = await apiClient.get('/dashboard');
      return response.data.data;
    },
    ...options,
  });
}

export function useFeed(params = {}, options = {}) {
  const normalized = cleanParams(params);
  return useQuery({
    queryKey: COMMUNITY_KEYS.feed(normalized),
    queryFn: async () => {
      const response = await apiClient.get('/feed', { params: normalized });
      return response.data;
    },
    ...options,
  });
}

export function useUserProfile(id, options = {}) {
  return useQuery({
    queryKey: COMMUNITY_KEYS.profile(id),
    queryFn: async () => {
      const response = await apiClient.get(`/users/${id}`);
      return response.data.data;
    },
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload) => {
      const response = await apiClient.patch('/users/me', payload);
      return response.data.data.user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, user);
      if (user?.id) {
        queryClient.invalidateQueries({ queryKey: COMMUNITY_KEYS.profile(user.id) });
      }
    },
  });
}

export function useFollowUserMutation(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient.post(`/users/${id}/follow`);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COMMUNITY_KEYS.profile(id) });
      queryClient.invalidateQueries({ queryKey: ['users', 'followers', id] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: COMMUNITY_KEYS.dashboard });
    },
  });
}

export function useUnfollowUserMutation(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await apiClient.delete(`/users/${id}/follow`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COMMUNITY_KEYS.profile(id) });
      queryClient.invalidateQueries({ queryKey: ['users', 'followers', id] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: COMMUNITY_KEYS.dashboard });
    },
  });
}

export function useUserFollowers(id, params = {}, options = {}) {
  const normalized = cleanParams(params);
  return useQuery({
    queryKey: COMMUNITY_KEYS.followers(id, normalized),
    queryFn: async () => {
      const response = await apiClient.get(`/users/${id}/followers`, { params: normalized });
      return response.data;
    },
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });
}

export function useUserFollowing(id, params = {}, options = {}) {
  const normalized = cleanParams(params);
  return useQuery({
    queryKey: COMMUNITY_KEYS.following(id, normalized),
    queryFn: async () => {
      const response = await apiClient.get(`/users/${id}/following`, { params: normalized });
      return response.data;
    },
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });
}
