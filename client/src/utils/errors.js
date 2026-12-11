/**
 * Normalises Axios/API errors into a consistent shape for UI components and forms.
 * Follows the backend `{ error: { code, message, details } }` envelope.
 */
export function parseApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  const payload = error?.response?.data?.error;
  const status = error?.response?.status ?? null;
  const code = payload?.code ?? null;
  const message =
    payload?.message ||
    (error?.message && !error?.response ? 'Unable to reach the Lostory server.' : fallbackMessage);
  const details = Array.isArray(payload?.details) ? payload.details : [];

  const fieldErrors = {};
  for (const detail of details) {
    if (detail?.path && !fieldErrors[detail.path]) {
      fieldErrors[detail.path] = detail.message;
    }
  }

  return {
    status,
    code,
    message,
    details,
    fieldErrors,
    isUnavailableEndpoint: status === 404 && code === 'ROUTE_NOT_FOUND',
    isUnauthenticated: status === 401 && code === 'UNAUTHENTICATED',
    isForbidden: status === 403 || code === 'FORBIDDEN',
    isNotFound: status === 404 && code !== 'ROUTE_NOT_FOUND',
  };
}
