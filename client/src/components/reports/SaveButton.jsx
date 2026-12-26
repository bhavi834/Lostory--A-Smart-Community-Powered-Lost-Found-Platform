import { Bookmark } from 'lucide-react';
import { useSavedReportIds, useToggleSavedReport } from '../../api/saved.js';
import { useAuth } from '../../hooks/useAuth.js';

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

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`${label}: ${report.title}`}
      disabled={!savedIds || toggle.isPending}
      onClick={() => toggle.mutate({ reportId: report.id, save: !saved })}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-2.5 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-60 sm:min-h-9 sm:min-w-9 ${className}`}
    >
      <Bookmark
        className={`h-4 w-4 ${saved ? 'fill-brand-violet text-brand-violet' : 'text-ink-secondary'}`}
        aria-hidden="true"
      />
      {showLabel ? <span>{saved ? 'Saved' : 'Save'}</span> : null}
    </button>
  );
}
