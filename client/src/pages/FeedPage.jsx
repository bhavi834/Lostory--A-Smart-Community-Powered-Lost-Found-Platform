import { Link, useSearchParams } from 'react-router-dom';
import { useFeed } from '../api/community.js';
import { ReportCard } from '../components/reports/ReportCard.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  UnavailableNotice,
} from '../components/ui/StateNotice.jsx';
import { parseApiError } from '../utils/errors.js';

export function FeedPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const { data, isLoading, isError, error, refetch } = useFeed({ page, limit: 12 });
  const reports = data?.data ?? [];
  const meta = data?.meta;
  const parsedError = isError ? parseApiError(error, 'Could not load your feed.') : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Following feed</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Recent open, matched, and recovered reports from community members you follow.
          </p>
        </div>
        <Link
          to="/reports"
          className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle sm:min-h-10"
        >
          Browse all reports
        </Link>
      </div>

      <section aria-labelledby="feed-reports-heading" className="mt-6">
        <h2 id="feed-reports-heading" className="sr-only">
          Reports from people you follow
        </h2>
        {isLoading ? (
          <LoadingState label="Loading reports from people you follow…" />
        ) : parsedError?.isUnavailableEndpoint ? (
          <UnavailableNotice
            feature="Following activity feed"
            endpoint="GET /api/feed"
            action={
              <Link
                to="/reports"
                className="inline-flex min-h-11 items-center rounded-lg bg-brand-violet px-4 py-2 text-xs font-semibold text-white hover:bg-brand-violet-deep sm:min-h-9"
              >
                Browse all community reports
              </Link>
            }
          />
        ) : isError ? (
          <ErrorBanner
            title="Could not load feed"
            message={parsedError?.message}
            onRetry={() => refetch()}
          />
        ) : reports.length === 0 ? (
          <EmptyState
            title="Your following feed is empty"
            description="Follow neighbours and community members on their profiles to see their lost and found updates here."
            action={
              <Link
                to="/reports"
                className="inline-flex min-h-11 items-center rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep sm:min-h-10"
              >
                Explore community reports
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
            <Pagination
              meta={meta}
              onPageChange={(nextPage) =>
                setSearchParams(nextPage > 1 ? { page: String(nextPage) } : {})
              }
            />
          </>
        )}
      </section>
    </div>
  );
}
