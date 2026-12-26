import { Bookmark } from 'lucide-react';
import { useSavedReportIds, useToggleSavedReport } from '../../api/saved.js';
import { useAuth } from '../../hooks/useAuth.js';
import { parseApiError } from '../../utils/errors.js';

/**
 * Bookmarks a report for the signed-in person. Renders nothing for visitors, because saving needs
 * an account, and nothing for the report's owner, who already finds it under "My reports".
 */
export function SaveButton({ report, className = '', showLabel = false }) {
  const { user, isAuthenticated } = useAuth();
  const { data: savedIds } = useSavedReportIds(isAuthenticated);
  const toggle = useToggleSavedReport();

  if (!isAuthenticated || report.owner?.id === user?.id) return null;

  const saved = Boolean(savedIds?.includes(report.id));
  const label = saved ? 'Remove from saved reports' : 'Save report';
  const failure = toggle.isError
    ? parseApiError(toggle.error, 'Could not update your saved reports.').message
    : '';

  return (
    <span className={`inline-flex ${className}`}>
      <button
        type="button"
        aria-pressed={saved}
        aria-label={`${label}: ${report.title}`}
        title={failure || undefined}
        disabled={!savedIds || toggle.isPending}
        onClick={() => toggle.mutate({ reportId: report.id, save: !saved })}
        className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border bg-surface px-2.5 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-60 sm:min-h-9 sm:min-w-9 ${
          failure ? 'border-rose-400' : 'border-border-strong'
        }`}
      >
        <Bookmark
          className={`h-4 w-4 ${saved ? 'fill-brand-violet text-brand-violet' : 'text-ink-secondary'}`}
          aria-hidden="true"
        />
        {showLabel ? <span>{saved ? 'Saved' : 'Save'}</span> : null}
      </button>
      {/* Announces a failed attempt; the button keeps its previous state because the change is rolled back. */}
      <span role="alert" className="sr-only">
        {failure}
      </span>
    </span>
  );
}
