import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useLoginMutation } from '../api/auth.js';
import { FormField } from '../components/ui/FormField.jsx';
import { ErrorBanner } from '../components/ui/StateNotice.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { parseApiError } from '../utils/errors.js';

export function LoginPage() {
  const { isAuthenticated, sessionExpired, clearSessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const redirectTarget = from
    ? `${from.pathname}${from.search || ''}${from.hash || ''}`
    : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [clientErrors, setClientErrors] = useState({});

  const loginMutation = useLoginMutation();

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const parsedError = loginMutation.isError
    ? parseApiError(loginMutation.error, 'Could not sign in.')
    : null;
  const fieldErrors = { ...(parsedError?.fieldErrors ?? {}), ...clientErrors };

  function validate() {
    const next = {};
    if (!email.trim()) next.email = 'Enter your email address';
    if (!password) next.password = 'Enter your password';
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setClientErrors(nextErrors);
      return;
    }
    setClientErrors({});
    try {
      await loginMutation.mutateAsync({ email: email.trim(), password });
      clearSessionExpired();
      navigate(redirectTarget, { replace: true });
    } catch {
      // Handled via loginMutation.error
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <div className="rounded-xl border border-border-hairline bg-surface p-6 sm:p-8">
        <div className="text-center">
          <img
            src="/lostory-logo.png"
            alt="Lostory"
            className="mx-auto h-24 w-auto object-contain"
          />
          <h1 className="mt-4 text-2xl font-bold text-ink">Sign in to Lostory</h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Manage your reports, check matches, and review private ownership claims.
          </p>
        </div>

        {sessionExpired ? (
          <div
            role="status"
            className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-950"
          >
            Your session ended. Please sign in again to continue.
          </div>
        ) : null}

        {parsedError && Object.keys(parsedError.fieldErrors).length === 0 ? (
          <div className="mt-5">
            <ErrorBanner
              title={
                parsedError.code === 'RATE_LIMITED' ? 'Too many sign-in attempts' : 'Sign in failed'
              }
              message={parsedError.message}
            />
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <FormField id="login-email" label="Email address" required error={fieldErrors.email}>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (clientErrors.email) setClientErrors((prev) => ({ ...prev, email: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              placeholder="asha@example.com"
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted sm:min-h-10"
            />
          </FormField>

          <FormField id="login-password" label="Password" required error={fieldErrors.password}>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (clientErrors.password) {
                    setClientErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-12 pl-3.5 text-sm text-ink sm:min-h-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex min-w-11 items-center justify-center px-3 text-ink-muted hover:text-ink"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </FormField>

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="min-h-11 w-full rounded-lg bg-brand-violet px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-violet-deep disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loginMutation.isPending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-secondary">
          New to Lostory?{' '}
          <Link to="/register" className="font-semibold text-brand-violet hover:text-brand-plum">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
