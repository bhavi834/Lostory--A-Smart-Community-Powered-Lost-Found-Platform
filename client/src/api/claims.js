import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, cleanParams } from './client.js';
import { REPORTS_KEYS } from './reports.js';

export const CLAIMS_KEYS = {
  all: ['claims'],
  list: (params) => ['claims', 'list', cleanParams(params)],
  reportClaims: (reportId) => ['claims', 'report', reportId],
  detail: (claimId) => ['claims', 'detail', claimId],
};

export function useReportClaims(reportId, options = {}) {
  return useQuery({
    queryKey: CLAIMS_KEYS.reportClaims(reportId),
    queryFn: async () => {
      const response = await apiClient.get(`/reports/${reportId}/claims`);
      return response.data.data;
    },
    enabled: Boolean(reportId) && (options.enabled ?? true),
    ...options,
  });
}

export function useClaims(params = {}, options = {}) {
  const normalized = cleanParams(params);
  return useQuery({
    queryKey: CLAIMS_KEYS.list(normalized),
    queryFn: async () => {
      const response = await apiClient.get('/claims', { params: normalized });
      return response.data;
    },
    ...options,
  });
}

export function useClaim(claimId, options = {}) {
  return useQuery({
    queryKey: CLAIMS_KEYS.detail(claimId),
    queryFn: async () => {
      const response = await apiClient.get(`/claims/${claimId}`);
      return response.data.data;
    },
    enabled: Boolean(claimId) && (options.enabled ?? true),
    ...options,
  });
}

export function useSubmitClaimMutation(reportId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ evidence, message, lostReportId }) => {
      const payload = {
        evidence,
        ...(message?.trim() ? { message: message.trim() } : {}),
        ...(lostReportId ? { lostReportId } : {}),
      };
      const response = await apiClient.post(`/reports/${reportId}/claims`, payload);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLAIMS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: REPORTS_KEYS.detail(reportId) });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useClaimActionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ claimId, action, note }) => {
      const body = note?.trim() ? { note: note.trim() } : {};
      const response = await apiClient.post(`/claims/${claimId}/${action}`, body);
      return response.data.data;
    },
    onSuccess: (claim) => {
      queryClient.invalidateQueries({ queryKey: CLAIMS_KEYS.all });
      if (claim?.report?.id) {
        queryClient.invalidateQueries({ queryKey: REPORTS_KEYS.detail(claim.report.id) });
        queryClient.invalidateQueries({ queryKey: CLAIMS_KEYS.reportClaims(claim.report.id) });
      }
      if (claim?.lostReport?.id) {
        queryClient.invalidateQueries({ queryKey: REPORTS_KEYS.detail(claim.lostReport.id) });
      }
      queryClient.invalidateQueries({ queryKey: REPORTS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
