import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AUTH_QUERY_KEY, useCurrentUser } from '../api/auth.js';
import { setSessionExpiredHandler } from '../api/client.js';
import { AuthContext } from './authContextValue.js';

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data: user = null, isLoading, isError, error, refetch } = useCurrentUser();
  const [sessionExpired, setSessionExpired] = useState(false);

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false);
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      const hadUser = Boolean(queryClient.getQueryData(AUTH_QUERY_KEY));
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      if (hadUser) {
        setSessionExpired(true);
      }
    });
    return () => setSessionExpiredHandler(null);
  }, [queryClient]);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      sessionError: isError ? error : null,
      sessionExpired: sessionExpired && !user,
      clearSessionExpired,
      refreshSession: refetch,
    }),
    [user, isLoading, isError, error, sessionExpired, clearSessionExpired, refetch],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
