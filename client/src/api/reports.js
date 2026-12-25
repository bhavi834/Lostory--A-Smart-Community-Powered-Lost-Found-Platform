import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, cleanParams } from './client.js';

export const REPORTS_KEYS = {
  all: ['reports'],
  list: (params) => ['reports', 'list', cleanParams(params)],
  mine: (params) => ['reports', 'mine', cleanParams(params)],
  detail: (id) => ['reports', 'detail', id],
  matches: (id, params) => ['reports', 'matches', id, cleanParams(params)],
};

/** A fresh key per form, so retrying the same submission cannot create a second report. */
export function newIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function buildCreatePayload(payload) {
  const { photos = [], type, title, description, category, color, location, eventDate } = payload;

  if (photos.length > 0) {
    const formData = new FormData();
    formData.append('type', type);
    formData.append('title', title);
    formData.append('description', description);
    formData.append('category', category);
    formData.append('color', color || '');
    formData.append('location[area]', location.area);
    formData.append('location[city]', location.city);
    formData.append('eventDate', eventDate);
    for (const file of photos) {
      formData.append('photos', file);
    }
    return formData;
  }

  return {
    type,
    title,
    description,
    category,
    ...(color ? { color } : {}),
    location,
    eventDate,
  };
}

export function useReports(params = {}, options = {}) {
  const normalized = cleanParams(params);
  return useQuery({
    queryKey: REPORTS_KEYS.list(normalized),
    queryFn: async () => {
      const response = await apiClient.get('/reports', { params: normalized });
      return response.data;
    },
    ...options,
  });
}

export function useMyReports(params = {}, options = {}) {
  const normalized = cleanParams(params);
  return useQuery({
    queryKey: REPORTS_KEYS.mine(normalized),
    queryFn: async () => {
      const response = await apiClient.get('/reports/mine', { params: normalized });
      return response.data;
    },
    ...options,
  });
}

export function useReport(id, options = {}) {
  return useQuery({
    queryKey: REPORTS_KEYS.detail(id),
    queryFn: async () => {
      const response = await apiClient.get(`/reports/${id}`);
      return response.data.data;
    },
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });
}

export function useReportMatches(id, params = {}, options = {}) {
  const normalized = cleanParams(params);
  return useQuery({
    queryKey: REPORTS_KEYS.matches(id, normalized),
    queryFn: async () => {
      const response = await apiClient.get(`/reports/${id}/matches`, { params: normalized });
      return response.data;
    },
    enabled: Boolean(id) && (options.enabled ?? true),
    ...options,
  });
}

export function useCreateReportMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ idempotencyKey, ...payload }) => {
      const body = buildCreatePayload(payload);
      const response = await apiClient.post('/reports', body, {
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      });
      // 200 instead of 201 means the server already had this idempotency key and returned the earlier report.
      return { report: response.data.data, replayed: response.status === 200 };
    },
    onSuccess: ({ report }) => {
      queryClient.setQueryData(REPORTS_KEYS.detail(report.id), report);
      queryClient.invalidateQueries({ queryKey: REPORTS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });
}

export function useUpdateReportMutation(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload) => {
      const response = await apiClient.patch(`/reports/${id}`, payload);
      return response.data.data;
    },
    onSuccess: (report) => {
      queryClient.setQueryData(REPORTS_KEYS.detail(id), report);
      queryClient.invalidateQueries({ queryKey: REPORTS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: REPORTS_KEYS.matches(id, {}) });
    },
  });
}

export function useUpdateReportStatusMutation(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (status) => {
      const response = await apiClient.patch(`/reports/${id}/status`, { status });
      return response.data.data;
    },
    onSuccess: (report) => {
      queryClient.setQueryData(REPORTS_KEYS.detail(id), report);
      queryClient.invalidateQueries({ queryKey: REPORTS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['claims'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });
}

export function useDeleteReportMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reportId) => {
      await apiClient.delete(`/reports/${reportId}`);
      return reportId;
    },
    onSuccess: (reportId) => {
      queryClient.removeQueries({ queryKey: REPORTS_KEYS.detail(reportId) });
      queryClient.invalidateQueries({ queryKey: REPORTS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['claims'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });
}

export function useAddReportPhotosMutation(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (files) => {
      const formData = new FormData();
      for (const file of files) {
        formData.append('photos', file);
      }
      const response = await apiClient.post(`/reports/${id}/photos`, formData);
      return response.data.data;
    },
    onSuccess: (report) => {
      queryClient.setQueryData(REPORTS_KEYS.detail(id), report);
      queryClient.invalidateQueries({ queryKey: REPORTS_KEYS.all });
    },
  });
}

export function useRemoveReportPhotoMutation(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (photoId) => {
      const response = await apiClient.delete(`/reports/${id}/photos/${photoId}`);
      return response.data.data;
    },
    onSuccess: (report) => {
      queryClient.setQueryData(REPORTS_KEYS.detail(id), report);
      queryClient.invalidateQueries({ queryKey: REPORTS_KEYS.all });
    },
  });
}
