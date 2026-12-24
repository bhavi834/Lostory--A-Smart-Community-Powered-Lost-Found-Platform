import axios from 'axios';

let onSessionExpired = null;

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

const AUTH_EXEMPT_PATHS = ['/auth/me', '/auth/login', '/auth/register', '/auth/logout'];

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const code = error?.response?.data?.error?.code;
    const url = error?.config?.url || '';
    const isAuthExempt = AUTH_EXEMPT_PATHS.some((path) => url.startsWith(path));

    if (status === 401 && code === 'UNAUTHENTICATED' && !isAuthExempt && onSessionExpired) {
      onSessionExpired();
    }
    return Promise.reject(error);
  },
);

export function cleanParams(params = {}) {
  const cleaned = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value;
    }
  }
  return cleaned;
}
