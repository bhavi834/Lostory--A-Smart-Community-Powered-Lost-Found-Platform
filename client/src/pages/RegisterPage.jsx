import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useRegisterMutation } from '../api/auth.js';
import { FormField } from '../components/ui/FormField.jsx';
import { ErrorBanner } from '../components/ui/StateNotice.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { parseApiError } from '../utils/errors.js';

export function RegisterPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [clientErrors, setClientErrors] = useState({});

  const registerMutation = useRegisterMutation();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const parsedError = registerMutation.isError
    ? parseApiError(registerMutation.error, 'Could not create your account.')
    : null;

  const serverFieldErrors = { ...(parsedError?.fieldErrors ?? {}) };
  if (parsedError?.code === 'EMAIL_TAKEN' && !serverFieldErrors.email) {
    serverFieldErrors.email = parsedError.message;
  }

  const fieldErrors = { ...serverFieldErrors, ...clientErrors };

  function validate() {
    const next = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (trimmedName.length < 2) next.name = 'Name must be at least 2 characters';
    else if (trimmedName.length > 60) next.name = 'Name must be at most 60 characters';

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Enter a valid email address';
    }

    if (password.length < 8) next.password = 'Password must be at least 8 characters';
    else if (password.length > 72) next.password = 'Password must be at most 72 characters';
    else if (!/[A-Za-z]/.test(password)) next.password = 'Password must contain a letter';
    else if (!/\d/.test(password)) next.password = 'Password must contain a number';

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
      await registerMutation.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigate('/dashboard', { replace: true });
    } catch {
      // Handled via registerMutation.error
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
          <h1 className="mt-4 text-2xl font-bold text-ink">Create your Lostory account</h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Post lost or found reports and receive match alerts. Your email stays private.
          </p>
        </div>

        {parsedError && Object.keys(serverFieldErrors).length === 0 ? (
          <div className="mt-5">
            <ErrorBanner
              title={
                parsedError.code === 'RATE_LIMITED'
                  ? 'Too many sign-up attempts'
                  : 'Registration failed'
              }
              message={parsedError.message}
            />
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <FormField id="register-name" label="Full name" required error={fieldErrors.name}>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (clientErrors.name) setClientErrors((prev) => ({ ...prev, name: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
              placeholder="Asha Rao"
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted sm:min-h-10"
            />
          </FormField>

          <FormField id="register-email" label="Email address" required error={fieldErrors.email}>
            <input
              id="register-email"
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
              aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
              placeholder="asha@example.com"
              className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted sm:min-h-10"
            />
          </FormField>

          <FormField
            id="register-password"
            label="Password"
            required
            hint="Use 8–72 characters with at least one letter and one number."
            error={fieldErrors.password}
          >
            <div className="relative">
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (clientErrors.password) {
                    setClientErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password
                    ? 'register-password-hint register-password-error'
                    : 'register-password-hint'
                }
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
            disabled={registerMutation.isPending}
            className="min-h-11 w-full rounded-lg bg-brand-violet px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-violet-deep disabled:cursor-not-allowed disabled:opacity-60"
          >
            {registerMutation.isPending ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-secondary">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-violet hover:text-brand-plum">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
