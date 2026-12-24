import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { Skeleton } from './Skeleton.jsx';

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-border-hairline bg-surface px-6 py-8"
    >
      <p className="text-center text-sm font-medium text-ink-secondary">{label}</p>
      <div className="mx-auto mt-5 max-w-md space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

export function EmptyState({ title, description, action = null }) {
  return (
    <div className="rounded-xl border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {description ? (
        <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-secondary">{description}</p>
      ) : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function ErrorBanner({ title = 'Something went wrong', message, onRetry = null }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-rose-900"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
        <div className="flex-1 text-sm">
          <p className="font-semibold">{title}</p>
          {message ? <p className="mt-0.5 text-rose-800">{message}</p> : null}
        </div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100 sm:min-h-9"
          >
            Try again
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function UnavailableNotice({ feature, endpoint, action = null }) {
  return (
    <div
      role="status"
      className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-amber-950"
    >
      <div className="flex items-start gap-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
        <div className="flex-1 text-sm">
          <p className="font-semibold">{feature} is not connected to the backend yet</p>
          <p className="mt-1 text-amber-900">
            The backend endpoint{' '}
            <code className="rounded bg-amber-100 px-1 py-0.5 text-xs">{endpoint}</code> returned{' '}
            <code>404 ROUTE_NOT_FOUND</code>. This community feature is being integrated on a
            parallel backend branch.
          </p>
          {action ? <div className="mt-3">{action}</div> : null}
        </div>
      </div>
    </div>
  );
}

export function SuccessBanner({ message, onDismiss = null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
    >
      <div className="flex items-center gap-2.5">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-emerald-800 underline hover:text-emerald-950 sm:min-h-8"
        >
          Dismiss
        </button>
      ) : null}
    </div>
  );
}
