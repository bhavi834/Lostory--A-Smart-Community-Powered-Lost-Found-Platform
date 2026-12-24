import { Calendar, Info, MapPin, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useReportMatches } from '../../api/reports.js';
import { useAuth } from '../../hooks/useAuth.js';
import { MATCH_DISCLAIMER } from '../../utils/constants.js';
import { parseApiError } from '../../utils/errors.js';
import { formatDate } from '../../utils/format.js';
import { EmptyState, ErrorBanner, LoadingState } from '../ui/StateNotice.jsx';
import { ReportTypeBadge } from '../ui/StatusBadge.jsx';

const SIGNAL_LABELS = {
  category: 'Category',
  description: 'Keywords',
  location: 'Location',
  date: 'Date proximity',
  color: 'Colour',
};

export function MatchesPanel({ report }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const isOpen = report?.status === 'open';
  const canLinkLostReport = Boolean(
    isAuthenticated &&
    user?.id &&
    report?.owner?.id === user.id &&
    report?.type === 'lost' &&
    isOpen,
  );

  const { data, isLoading, isError, error, refetch } = useReportMatches(
    report?.id,
    { limit: 10, minScore: 35 },
    { enabled: Boolean(isAuthenticated && isOpen && report?.id) },
  );

  if (!isOpen) {
    return (
      <section
        aria-labelledby="matches-heading"
        className="rounded-xl border border-border-hairline bg-surface p-6"
      >
        <h2 id="matches-heading" className="text-lg font-semibold text-ink">
          Suggested matches
        </h2>
        <p className="mt-2 text-sm text-ink-secondary">
          Matching suggestions are only shown while a report is open.
        </p>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section
        aria-labelledby="matches-heading"
        className="rounded-xl border border-border-hairline bg-surface p-6"
      >
        <h2 id="matches-heading" className="text-lg font-semibold text-ink">
          Suggested matches
        </h2>
        <p className="mt-2 text-sm text-ink-secondary">
          Sign in to see explainable similarity matches between this {report.type} report and open{' '}
          {report.type === 'lost' ? 'found' : 'lost'} items.
        </p>
        <Link
          to="/login"
          state={{ from: location }}
          className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep sm:min-h-10"
        >
          Sign in to view matches
        </Link>
      </section>
    );
  }

  const matches = data?.data ?? [];
  const note = data?.meta?.note || MATCH_DISCLAIMER;
  const parsedError = isError ? parseApiError(error, 'Could not compute matches.') : null;

  return (
    <section
      aria-labelledby="matches-heading"
      className="rounded-xl border border-border-hairline bg-surface p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-violet" aria-hidden="true" />
          <h2 id="matches-heading" className="text-lg font-semibold text-ink">
            Suggested matches
          </h2>
        </div>
        {data?.meta ? (
          <span className="text-xs font-medium text-ink-muted">
            {data.meta.count} candidate{data.meta.count === 1 ? '' : 's'}
          </span>
        ) : null}
      </div>

      <div
        role="note"
        className="mt-3 flex items-start gap-2.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs font-medium text-brand-plum"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-violet" aria-hidden="true" />
        <span>{note}</span>
      </div>

      <div className="mt-4">
        {isLoading ? (
          <LoadingState label="Scoring open counterpart reports…" />
        ) : isError ? (
          <ErrorBanner
            title="Could not load match suggestions"
            message={parsedError?.message}
            onRetry={() => refetch()}
          />
        ) : matches.length === 0 ? (
          <EmptyState
            title="No close matches yet"
            description="No open opposite-type reports scored 35% or higher yet. Lostory checks again automatically when new reports are posted."
          />
        ) : (
          <ul className="space-y-4">
            {matches.map(({ report: matched, score, breakdown }, index) => (
              <li
                key={matched.id}
                className="rounded-xl border border-border-hairline bg-canvas p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <ReportTypeBadge type={matched.type} />
                      <Link
                        to={`/reports/${matched.id}`}
                        className="text-base font-semibold text-ink hover:text-brand-violet"
                      >
                        {matched.title}
                      </Link>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                        {matched.location?.area}, {matched.location?.city}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                        {formatDate(matched.eventDate)}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 self-start rounded-lg border border-indigo-200 bg-surface px-3 py-1.5 sm:text-right">
                    <p className="text-sm font-bold text-brand-plum">{score}% similarity</p>
                    <p className="text-[11px] text-ink-muted">Weighted score</p>
                  </div>
                </div>

                {breakdown ? (
                  // The strongest match starts open; the rest stay one tap away so the page stays short on phones.
                  <details
                    open={index === 0}
                    className="group mt-4 border-t border-border-hairline pt-3"
                  >
                    <summary className="cursor-pointer list-none text-xs font-semibold text-brand-violet marker:content-none hover:text-brand-plum">
                      <span className="group-open:hidden">Show why it scored {score}%</span>
                      <span className="hidden group-open:inline">Hide score breakdown</span>
                    </summary>
                    <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                      {Object.entries(breakdown).map(([signalKey, detail]) => (
                        <div
                          key={signalKey}
                          className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 rounded-md bg-surface px-3 py-2 text-xs"
                        >
                          <dt className="font-semibold text-ink">
                            {SIGNAL_LABELS[signalKey] ?? signalKey} (
                            {Math.round(detail.weight * 100)}
                            %)
                          </dt>
                          <dd className="font-medium text-brand-blue">
                            {Math.round(detail.score * 100)}%
                          </dd>
                          <dd className="col-span-2 mt-0.5 text-ink-secondary">{detail.reason}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                ) : null}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <Link
                    to={
                      canLinkLostReport && matched.type === 'found'
                        ? `/reports/${matched.id}?lostReportId=${encodeURIComponent(report.id)}`
                        : `/reports/${matched.id}`
                    }
                    className="inline-flex min-h-11 items-center py-1 text-xs font-semibold text-brand-violet hover:text-brand-plum sm:min-h-8"
                  >
                    {canLinkLostReport && matched.type === 'found'
                      ? 'Inspect & claim match →'
                      : 'Inspect report →'}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
