import { Plus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMyReports } from '../api/reports.js';
import { ReportCard } from '../components/reports/ReportCard.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/StateNotice.jsx';
import { ALL_REPORT_STATUSES, REPORT_TYPES } from '../utils/constants.js';
import { parseApiError } from '../utils/errors.js';

export function MyReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';
  const type = searchParams.get('type') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const { data, isLoading, isError, error, refetch } = useMyReports({
    status,
    type,
    page,
    limit: 12,
  });

  const reports = data?.data ?? [];
  const meta = data?.meta;
  const parsedError = isError ? parseApiError(error, 'Could not load your reports.') : null;

  function updateParams(updates) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (!value || (key === 'page' && value === 1)) next.delete(key);
      else next.set(key, String(value));
    }
    if (!('page' in updates)) next.delete('page');
    setSearchParams(next);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">
            My reports &amp; recovery history
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Manage all lost and found reports you posted, including closed and recovered items.
          </p>
        </div>

        <Link
          to="/reports/new"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep sm:min-h-10"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New report
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-border-hairline pb-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={status === ''}
            onClick={() => updateParams({ status: '' })}
            className={`inline-flex min-h-11 items-center rounded-lg px-3.5 py-1.5 text-sm font-semibold sm:min-h-9 ${
              status === ''
                ? 'bg-brand-violet text-white'
                : 'border border-border-strong bg-surface text-ink-secondary hover:text-ink'
            }`}
          >
            All statuses
          </button>
          {ALL_REPORT_STATUSES.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={status === item.value}
              onClick={() => updateParams({ status: item.value })}
              className={`inline-flex min-h-11 items-center rounded-lg px-3.5 py-1.5 text-sm font-semibold sm:min-h-9 ${
                status === item.value
                  ? 'bg-brand-violet text-white'
                  : 'border border-border-strong bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="my-reports-type" className="text-xs font-semibold text-ink-secondary">
            Type
          </label>
          <select
            id="my-reports-type"
            value={type}
            onChange={(event) => updateParams({ type: event.target.value })}
            className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-sm text-ink sm:min-h-9"
          >
            <option value="">All types</option>
            {REPORT_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section aria-labelledby="my-reports-results-heading" className="mt-6">
        <h2 id="my-reports-results-heading" className="sr-only">
          Your filtered reports
        </h2>
        {isLoading ? (
          <LoadingState label="Loading your reports…" />
        ) : isError ? (
          <ErrorBanner
            title="Could not load your reports"
            message={parsedError?.message}
            onRetry={() => refetch()}
          />
        ) : reports.length === 0 ? (
          <EmptyState
            title={status === 'recovered' ? 'No recovered items yet' : 'No reports match this view'}
            description={
              status || type
                ? 'Try switching status or type filters to see your other reports.'
                : 'Post a lost or found item report to start tracking matches and claims.'
            }
            action={
              <Link
                to="/reports/new"
                className="inline-flex min-h-11 items-center rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep sm:min-h-10"
              >
                Create your first report
              </Link>
            }
          />
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {reports.map((report, index) => (
                <ReportCard key={report.id} report={report} eager={index < 6} />
              ))}
            </div>
            <Pagination meta={meta} onPageChange={(nextPage) => updateParams({ page: nextPage })} />
          </>
        )}
      </section>
    </div>
  );
}
