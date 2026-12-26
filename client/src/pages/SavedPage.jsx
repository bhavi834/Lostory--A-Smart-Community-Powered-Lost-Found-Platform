import { useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  useDeleteSavedSearch,
  useSavedReports,
  useSavedSearches,
  useToggleSavedReport,
} from '../api/saved.js';
import { ReportCard } from '../components/reports/ReportCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/StateNotice.jsx';
import { getCategoryLabel } from '../utils/format.js';
import { parseApiError } from '../utils/errors.js';

const TABS = [
  { id: 'reports', label: 'Saved reports' },
  { id: 'searches', label: 'Saved searches' },
];

/** Describes a saved search in words, e.g. "found · wallet · Pune · "black"". */
function describeFilters(filters) {
  return [
    filters.type,
    filters.category ? getCategoryLabel(filters.category) : null,
    filters.color,
    filters.city,
    filters.q ? `"${filters.q}"` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function SavedReportsTab() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useSavedReports({ page, limit: 12 });
  const toggle = useToggleSavedReport();

  if (isLoading) return <LoadingState label="Loading your saved reports…" />;
  if (isError) {
    return (
      <ErrorBanner
        title="Could not load saved reports"
        message={parseApiError(error, 'Try again in a moment.').message}
        onRetry={() => refetch()}
      />
    );
  }
  if (data.data.length === 0 && page === 1) {
    return (
      <EmptyState
        title="No saved reports yet"
        description="Use the bookmark on a report to keep it here, so you can come back to it without searching again."
        action={
          <Link
            to="/reports"
            className="inline-flex min-h-11 items-center rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep sm:min-h-10"
          >
            Browse reports
          </Link>
        }
      />
    );
  }

  return (
    <>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.data.map((item) => (
          <li key={item.id} className="relative">
            {item.report ? (
              <ReportCard report={item.report} />
            ) : (
              <div className="flex h-full flex-col justify-between rounded-xl border border-dashed border-border-strong bg-surface p-4">
                <p className="text-sm text-ink-secondary">
                  This report is no longer available. It may have been closed or deleted by its
                  owner.
                </p>
                <Button
                  variant="secondary"
                  className="mt-4 self-start"
                  disabled={toggle.isPending}
                  onClick={() => toggle.mutate({ reportId: item.reportId, save: false })}
                >
                  Remove from saved
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Pagination meta={data.meta} onPageChange={setPage} />
    </>
  );
}

function SavedSearchesTab() {
  const { data, isLoading, isError, error, refetch } = useSavedSearches();
  const remove = useDeleteSavedSearch();

  if (isLoading) return <LoadingState label="Loading your saved searches…" />;
  if (isError) {
    return (
      <ErrorBanner
        title="Could not load saved searches"
        message={parseApiError(error, 'Try again in a moment.').message}
        onRetry={() => refetch()}
      />
    );
  }
  if (data.length === 0) {
    return (
      <EmptyState
        title="No saved searches yet"
        description="Set filters on the browse page, then choose “Save this search” to run it again later in one click."
        action={
          <Link
            to="/reports"
            className="inline-flex min-h-11 items-center rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep sm:min-h-10"
          >
            Browse reports
          </Link>
        }
      />
    );
  }

  return (
    <ul className="divide-y divide-border-hairline rounded-xl border border-border-hairline bg-surface">
      {data.map((search) => (
        <li key={search.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-ink">{search.name}</p>
            <p className="truncate text-sm text-ink-secondary">{describeFilters(search.filters)}</p>
          </div>
          <Link
            to={`/reports?${new URLSearchParams(search.filters).toString()}`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-brand-blue px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-blue-deep sm:min-h-9"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Run search
          </Link>
          <Button
            variant="secondary"
            aria-label={`Delete saved search ${search.name}`}
            disabled={remove.isPending}
            onClick={() => remove.mutate(search.id)}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </li>
      ))}
    </ul>
  );
}

export function SavedPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'searches' ? 'searches' : 'reports';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">Saved</h1>
      <p className="mt-1 text-sm text-ink-secondary">
        Reports you bookmarked and searches you want to repeat.
      </p>

      <div
        role="tablist"
        aria-label="Saved items"
        className="mt-5 flex gap-1 border-b border-border-hairline"
      >
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`saved-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls="saved-panel"
            onClick={() => setSearchParams(item.id === 'reports' ? {} : { tab: item.id })}
            className={`min-h-11 border-b-2 px-4 text-sm font-semibold ${
              tab === item.id
                ? 'border-brand-violet text-brand-plum'
                : 'border-transparent text-ink-secondary hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div id="saved-panel" role="tabpanel" aria-labelledby={`saved-tab-${tab}`} className="mt-6">
        {tab === 'reports' ? <SavedReportsTab /> : <SavedSearchesTab />}
      </div>
    </div>
  );
}
