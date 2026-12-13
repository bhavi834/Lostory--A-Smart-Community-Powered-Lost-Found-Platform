import { ArrowRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useClaims } from '../api/claims.js';
import { useDashboard } from '../api/community.js';
import { useNotifications } from '../api/notifications.js';
import { useMyReports } from '../api/reports.js';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  UnavailableNotice,
} from '../components/ui/StateNotice.jsx';
import {
  ClaimStatusBadge,
  ReportStatusBadge,
  ReportTypeBadge,
} from '../components/ui/StatusBadge.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { parseApiError } from '../utils/errors.js';
import { formatRelativeTime } from '../utils/format.js';

export function DashboardPage() {
  const { user } = useAuth();

  const dashboardQuery = useDashboard();
  const myReportsQuery = useMyReports({ limit: 4 });
  const claimsToReviewQuery = useClaims({ role: 'finder', status: 'pending', limit: 4 });
  const unreadNotificationsQuery = useNotifications({ unread: true, page: 1, limit: 4 });

  const dashboardError = dashboardQuery.isError
    ? parseApiError(dashboardQuery.error, 'Could not load dashboard metrics.')
    : null;
  const stats = dashboardQuery.data;

  const myReports = myReportsQuery.data?.data ?? [];
  const pendingClaims = claimsToReviewQuery.data?.data ?? [];
  const unreadNotifications = unreadNotificationsQuery.data?.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Welcome back, {user?.name}</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Your active reports, claims needing review, and recent alerts in one place.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/reports/new?type=lost"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep sm:min-h-10"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Report lost
          </Link>
          <Link
            to="/reports/new?type=found"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-brand-blue-deep sm:min-h-10"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Report found
          </Link>
        </div>
      </div>

      <section aria-labelledby="dashboard-summary-heading" className="mt-6">
        <h2 id="dashboard-summary-heading" className="sr-only">
          Account summary counts
        </h2>
        {dashboardQuery.isLoading ? (
          <LoadingState label="Loading account summary…" />
        ) : dashboardError?.isUnavailableEndpoint ? (
          <UnavailableNotice feature="Dashboard summary counts" endpoint="GET /api/dashboard" />
        ) : dashboardQuery.isError ? (
          <ErrorBanner
            title="Could not load dashboard counts"
            message={dashboardError?.message}
            onRetry={() => dashboardQuery.refetch()}
          />
        ) : stats ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Link
              to="/my-reports?status=open"
              className="rounded-xl border border-border-hairline bg-surface p-4 hover:border-brand-periwinkle"
            >
              <p className="text-xs font-medium text-ink-muted">Open reports</p>
              <p className="mt-1 text-2xl font-bold text-ink">{stats.reports?.open ?? 0}</p>
            </Link>
            <Link
              to="/my-reports?status=recovered"
              className="rounded-xl border border-border-hairline bg-surface p-4 hover:border-brand-periwinkle"
            >
              <p className="text-xs font-medium text-ink-muted">Recovered</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">
                {stats.reports?.recovered ?? 0}
              </p>
            </Link>
            <Link
              to="/claims?role=finder"
              className="rounded-xl border border-border-hairline bg-surface p-4 hover:border-brand-periwinkle"
            >
              <p className="text-xs font-medium text-ink-muted">Claims to review</p>
              <p className="mt-1 text-2xl font-bold text-brand-violet">
                {stats.claimsToReview ?? 0}
              </p>
            </Link>
            <Link
              to="/claims?role=claimant"
              className="rounded-xl border border-border-hairline bg-surface p-4 hover:border-brand-periwinkle"
            >
              <p className="text-xs font-medium text-ink-muted">My active claims</p>
              <p className="mt-1 text-2xl font-bold text-ink">{stats.myActiveClaims ?? 0}</p>
            </Link>
            <Link
              to="/notifications"
              className="rounded-xl border border-border-hairline bg-surface p-4 hover:border-brand-periwinkle"
            >
              <p className="text-xs font-medium text-ink-muted">Unread alerts</p>
              <p className="mt-1 text-2xl font-bold text-brand-blue">
                {stats.unreadNotifications ?? 0}
              </p>
            </Link>
            <Link
              to={`/users/${user?.id}`}
              className="rounded-xl border border-border-hairline bg-surface p-4 hover:border-brand-periwinkle"
            >
              <p className="text-xs font-medium text-ink-muted">Followers / Following</p>
              <p className="mt-1 text-xl font-bold text-ink">
                {stats.followers ?? 0} / {stats.following ?? 0}
              </p>
            </Link>
          </div>
        ) : null}
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="my-recent-reports-heading"
          className="rounded-xl border border-border-hairline bg-surface p-5 lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="my-recent-reports-heading" className="text-base font-semibold text-ink">
              Your recent reports
            </h2>
            <Link
              to="/my-reports"
              className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-brand-violet hover:text-brand-plum sm:min-h-8"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4">
            {myReportsQuery.isLoading ? (
              <LoadingState label="Loading your reports…" />
            ) : myReportsQuery.isError ? (
              <ErrorBanner
                title="Could not load your reports"
                message={parseApiError(myReportsQuery.error).message}
                onRetry={() => myReportsQuery.refetch()}
              />
            ) : myReports.length === 0 ? (
              <EmptyState
                title="No reports posted yet"
                description="Create a lost or found report to let Lostory match it for you."
              />
            ) : (
              <ul className="divide-y divide-border-hairline">
                {myReports.map((report) => (
                  <li
                    key={report.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <ReportTypeBadge type={report.type} />
                        <ReportStatusBadge status={report.status} />
                      </div>
                      <Link
                        to={`/reports/${report.id}`}
                        className="mt-1 block truncate py-1 text-sm font-semibold text-ink hover:text-brand-violet"
                      >
                        {report.title}
                      </Link>
                      <p className="text-xs text-ink-muted">
                        {report.location?.area}, {report.location?.city}
                      </p>
                    </div>
                    <Link
                      to={`/reports/${report.id}`}
                      className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-blue hover:underline sm:min-h-8"
                    >
                      Open →
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <div className="space-y-6 lg:col-span-5">
          <section
            aria-labelledby="pending-reviews-heading"
            className="rounded-xl border border-border-hairline bg-surface p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="pending-reviews-heading" className="text-base font-semibold text-ink">
                Claims awaiting your review
              </h2>
              <Link
                to="/claims?role=finder"
                className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-violet hover:text-brand-plum sm:min-h-8"
              >
                All claims →
              </Link>
            </div>

            <div className="mt-4">
              {claimsToReviewQuery.isLoading ? (
                <LoadingState label="Checking claims…" />
              ) : claimsToReviewQuery.isError ? (
                <ErrorBanner
                  title="Could not load claims"
                  message={parseApiError(claimsToReviewQuery.error).message}
                />
              ) : pendingClaims.length === 0 ? (
                <p className="text-sm text-ink-secondary">
                  No pending ownership claims waiting for your decision.
                </p>
              ) : (
                <ul className="space-y-3">
                  {pendingClaims.map((claim) => (
                    <li
                      key={claim.id}
                      className="rounded-lg border border-border-hairline bg-canvas p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <ClaimStatusBadge status={claim.status} />
                        <span className="text-xs text-ink-muted">
                          {formatRelativeTime(claim.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-ink">{claim.report?.title}</p>
                      <p className="text-xs text-ink-secondary">Claimant: {claim.claimant?.name}</p>
                      {claim.report?.id ? (
                        <Link
                          to={`/reports/${claim.report.id}/claims`}
                          className="mt-1 inline-flex min-h-11 items-center text-xs font-semibold text-brand-violet hover:underline sm:min-h-8"
                        >
                          Review private proof →
                        </Link>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section
            aria-labelledby="unread-alerts-heading"
            className="rounded-xl border border-border-hairline bg-surface p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="unread-alerts-heading" className="text-base font-semibold text-ink">
                Unread notifications
              </h2>
              <Link
                to="/notifications"
                className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-violet hover:text-brand-plum sm:min-h-8"
              >
                View all →
              </Link>
            </div>

            <div className="mt-4">
              {unreadNotificationsQuery.isLoading ? (
                <LoadingState label="Checking notifications…" />
              ) : unreadNotificationsQuery.isError ? (
                <ErrorBanner
                  title="Could not load notifications"
                  message={parseApiError(unreadNotificationsQuery.error).message}
                />
              ) : unreadNotifications.length === 0 ? (
                <p className="text-sm text-ink-secondary">You have no unread notifications.</p>
              ) : (
                <ul className="space-y-2.5">
                  {unreadNotifications.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-lg border border-indigo-200 bg-indigo-50/35 px-3 py-2.5 text-xs text-ink"
                    >
                      <p>{item.message}</p>
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
