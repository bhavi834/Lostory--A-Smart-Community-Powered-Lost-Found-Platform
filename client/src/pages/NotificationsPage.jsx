import { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotifications,
} from '../api/notifications.js';
import { Pagination } from '../components/ui/Pagination.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SuccessBanner,
} from '../components/ui/StateNotice.jsx';
import { parseApiError } from '../utils/errors.js';
import { formatRelativeTime } from '../utils/format.js';

const TYPE_LABELS = {
  claim_submitted: 'New claim',
  claim_approved: 'Claim approved',
  claim_rejected: 'Claim rejected',
  claim_withdrawn: 'Claim withdrawn',
  claim_cancelled: 'Approval cancelled',
  item_recovered: 'Item recovered',
  potential_match: 'Potential match',
  new_follower: 'New follower',
};

function NotificationLinks({ notification }) {
  const links = [];

  if (notification.type === 'potential_match') {
    if (notification.report?.id) {
      links.push({ to: `/reports/${notification.report.id}`, label: 'Your report' });
    }
    if (notification.relatedReport?.id) {
      links.push({ to: `/reports/${notification.relatedReport.id}`, label: 'View matched report' });
    }
  } else if (notification.type === 'claim_submitted' || notification.type === 'claim_withdrawn') {
    if (notification.report?.id) {
      links.push({ to: `/reports/${notification.report.id}/claims`, label: 'Review claims' });
    }
  } else if (
    notification.type === 'claim_approved' ||
    notification.type === 'claim_rejected' ||
    notification.type === 'claim_cancelled' ||
    notification.type === 'item_recovered'
  ) {
    links.push({ to: '/claims', label: 'Open claims' });
    if (notification.report?.id) {
      links.push({ to: `/reports/${notification.report.id}`, label: 'View report' });
    }
  } else if (notification.type === 'new_follower' && notification.actor?.id) {
    links.push({ to: `/users/${notification.actor.id}`, label: 'View profile' });
  }

  if (links.length === 0) return null;

  return (
    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
      {links.map((item) => (
        <Link
          key={item.to + item.label}
          to={item.to}
          className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-violet hover:text-brand-plum sm:min-h-7"
        >
          {item.label} →
        </Link>
      ))}
    </div>
  );
}

export function NotificationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const unreadOnly = searchParams.get('unread') === 'true';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const { data, isLoading, isError, error, refetch } = useNotifications({
    ...(unreadOnly ? { unread: true } : {}),
    page,
    limit: 20,
  });

  const markReadMutation = useMarkNotificationReadMutation();
  const markAllMutation = useMarkAllNotificationsReadMutation();
  const [feedback, setFeedback] = useState('');
  const [actionError, setActionError] = useState('');

  const notifications = data?.data ?? [];
  const meta = data?.meta;
  const unreadCount = meta?.unreadCount ?? 0;
  const parsedError = isError ? parseApiError(error, 'Could not load notifications.') : null;

  function updateParams(updates) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (!value || (key === 'page' && value === 1)) next.delete(key);
      else next.set(key, String(value));
    }
    if (!('page' in updates)) next.delete('page');
    setSearchParams(next);
  }

  async function handleMarkRead(notificationId) {
    setActionError('');
    try {
      await markReadMutation.mutateAsync(notificationId);
    } catch (err) {
      setActionError(parseApiError(err, 'Could not mark notification as read.').message);
    }
  }

  async function handleMarkAllRead() {
    setFeedback('');
    setActionError('');
    try {
      const result = await markAllMutation.mutateAsync();
      setFeedback(`Marked ${result.updated} notification(s) as read.`);
    } catch (err) {
      setActionError(parseApiError(err, 'Could not mark notifications as read.').message);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Updates on matches, ownership claims, recoveries, and community followers.
          </p>
        </div>

        {unreadCount > 0 ? (
          <button
            type="button"
            disabled={markAllMutation.isPending}
            onClick={handleMarkAllRead}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:opacity-50 sm:min-h-9"
          >
            <CheckCheck className="h-4 w-4 text-brand-violet" aria-hidden="true" />
            Mark all read ({unreadCount})
          </button>
        ) : null}
      </div>

      <div className="mt-5 flex items-center gap-2 border-b border-border-hairline pb-4">
        <button
          type="button"
          aria-pressed={!unreadOnly}
          onClick={() => updateParams({ unread: '' })}
          className={`inline-flex min-h-11 items-center rounded-lg px-3.5 py-1.5 text-sm font-semibold sm:min-h-9 ${
            !unreadOnly
              ? 'bg-brand-violet text-white'
              : 'border border-border-strong bg-surface text-ink-secondary hover:text-ink'
          }`}
        >
          All
        </button>
        <button
          type="button"
          aria-pressed={unreadOnly}
          onClick={() => updateParams({ unread: 'true' })}
          className={`inline-flex min-h-11 items-center rounded-lg px-3.5 py-1.5 text-sm font-semibold sm:min-h-9 ${
            unreadOnly
              ? 'bg-brand-violet text-white'
              : 'border border-border-strong bg-surface text-ink-secondary hover:text-ink'
          }`}
        >
          Unread only
        </button>
      </div>

      {feedback ? (
        <div className="mt-4">
          <SuccessBanner message={feedback} onDismiss={() => setFeedback('')} />
        </div>
      ) : null}

      {actionError ? (
        <div className="mt-4">
          <ErrorBanner title="Notification update failed" message={actionError} />
        </div>
      ) : null}

      <div className="mt-6">
        {isLoading ? (
          <LoadingState label="Loading notifications…" />
        ) : isError ? (
          <ErrorBanner
            title="Could not load notifications"
            message={parsedError?.message}
            onRetry={() => refetch()}
          />
        ) : notifications.length === 0 ? (
          <EmptyState
            title={unreadOnly ? 'You are all caught up' : 'No notifications yet'}
            description={
              unreadOnly
                ? 'You have no unread notifications right now.'
                : 'When potential matches or claim updates happen, they will show up here.'
            }
          />
        ) : (
          <>
            <ul className="space-y-3">
              {notifications.map((notification) => (
                <li
                  key={notification.id}
                  className={`rounded-xl border p-4 transition ${
                    notification.read
                      ? 'border-border-hairline bg-surface'
                      : 'border-indigo-200 bg-indigo-50/35'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!notification.read ? (
                          <>
                            <span
                              className="inline-block h-2 w-2 rounded-full bg-brand-blue"
                              aria-hidden="true"
                            />
                            <span className="sr-only">Unread</span>
                          </>
                        ) : (
                          <Bell className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                        )}
                        <span className="text-xs font-semibold text-brand-plum">
                          {TYPE_LABELS[notification.type] ?? notification.type}
                        </span>
                        <span className="text-xs text-ink-muted">
                          · {formatRelativeTime(notification.createdAt)}
                        </span>
                      </div>

                      <p className="mt-1.5 text-sm text-ink">{notification.message}</p>
                      <NotificationLinks notification={notification} />
                    </div>

                    {!notification.read ? (
                      <button
                        type="button"
                        disabled={markReadMutation.isPending}
                        onClick={() => handleMarkRead(notification.id)}
                        className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:opacity-50 sm:min-h-9"
                      >
                        Mark read
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            <Pagination meta={meta} onPageChange={(nextPage) => updateParams({ page: nextPage })} />
          </>
        )}
      </div>
    </div>
  );
}
