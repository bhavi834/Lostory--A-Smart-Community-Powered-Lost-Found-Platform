import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, cleanParams } from './client.js';

export const SAVED_KEYS = {
  ids: ['saved', 'ids'],
  reports: (params) => ['saved', 'reports', cleanParams(params)],
  searches: ['saved', 'searches'],
};

/** Ids of every saved report, so cards and detail pages can show their state from one request. */
export function useSavedReportIds(enabled = true) {
  return useQuery({
    queryKey: SAVED_KEYS.ids,
    queryFn: async () => (await apiClient.get('/saved/reports/ids')).data.data,
    enabled,
    staleTime: 60_000,
  });
}

export function useSavedReports(params = {}) {
  return useQuery({
    queryKey: SAVED_KEYS.reports(params),
    queryFn: async () =>
      (await apiClient.get('/saved/reports', { params: cleanParams(params) })).data,
  });
}

export function useToggleSavedReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ reportId, save }) => {
      if (save) await apiClient.put(`/saved/reports/${reportId}`);
      else await apiClient.delete(`/saved/reports/${reportId}`);
    },
    // Updates the id list immediately so the heart responds at once; rolls back on failure.
    onMutate: async ({ reportId, save }) => {
      await queryClient.cancelQueries({ queryKey: SAVED_KEYS.ids });
      const previous = queryClient.getQueryData(SAVED_KEYS.ids);
      queryClient.setQueryData(SAVED_KEYS.ids, (ids = []) =>
        save ? [...new Set([reportId, ...ids])] : ids.filter((id) => id !== reportId),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(SAVED_KEYS.ids, context?.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: SAVED_KEYS.ids });
      queryClient.invalidateQueries({ queryKey: ['saved', 'reports'] });
    },
  });
}

export function useSavedSearches() {
  return useQuery({
    queryKey: SAVED_KEYS.searches,
    queryFn: async () => (await apiClient.get('/saved/searches')).data.data,
  });
}

export function useCreateSavedSearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => (await apiClient.post('/saved/searches', payload)).data.data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SAVED_KEYS.searches }),
  });
}

export function useRenameSavedSearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }) =>
      (await apiClient.patch(`/saved/searches/${id}`, { name })).data.data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SAVED_KEYS.searches }),
  });
}

export function useDeleteSavedSearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      await apiClient.delete(`/saved/searches/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SAVED_KEYS.searches }),
  });
}
