import { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Edit3,
  MapPin,
  Share2,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  useDeleteReportMutation,
  useReport,
  useUpdateReportStatusMutation,
} from '../api/reports.js';
import { ClaimSubmissionCard } from '../components/claims/ClaimSubmissionCard.jsx';
import { MatchesPanel } from '../components/reports/MatchesPanel.jsx';
import { SaveButton } from '../components/reports/SaveButton.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { ErrorBanner, LoadingState, SuccessBanner } from '../components/ui/StateNotice.jsx';
import { ReportStatusBadge, ReportTypeBadge } from '../components/ui/StatusBadge.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { parseApiError } from '../utils/errors.js';
import { formatDate, formatRelativeTime, getCategoryLabel, getColorMeta } from '../utils/format.js';

export function ReportDetailPage() {
  const { id } = useParams();
  return <ReportDetailContent key={id} id={id} />;
}

function ReportDetailContent({ id }) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const { data: report, isLoading, isError, error, refetch } = useReport(id);
  const statusMutation = useUpdateReportStatusMutation(id);
  const deleteMutation = useDeleteReportMutation();

  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [confirmAction, setConfirmAction] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const location = useLocation();
  const [feedback, setFeedback] = useState(() => location.state?.notice ?? '');
  const [actionError, setActionError] = useState('');

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <LoadingState label="Loading report details…" />
      </div>
    );
  }

  if (isError || !report) {
    const parsedError = parseApiError(error, 'Could not load this report.');
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link
          to="/reports"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to community reports
        </Link>
        <ErrorBanner
          title={parsedError.isNotFound ? 'Report not found' : 'Could not load report'}
          message={parsedError.message}
          onRetry={parsedError.isNotFound ? null : () => refetch()}
        />
      </div>
    );
  }

  const isOwner = Boolean(isAuthenticated && user?.id && report.owner?.id === user.id);
  const photos = report.photos ?? [];
  const activePhoto = photos[selectedPhotoIndex] ?? photos[0] ?? null;
  const colorMeta = getColorMeta(report.color);

  async function handleCopyShareLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  }

  async function handleConfirmedAction() {
    setActionError('');
    try {
      if (confirmAction === 'close') {
        await statusMutation.mutateAsync('closed');
        setFeedback('Report closed. Pending claims on this item have been closed.');
      } else if (confirmAction === 'reopen') {
        await statusMutation.mutateAsync('open');
        setFeedback('Report reopened and visible in community discovery again.');
      } else if (confirmAction === 'recover') {
        await statusMutation.mutateAsync('recovered');
        setFeedback('Report marked as recovered.');
      } else if (confirmAction === 'delete') {
        await deleteMutation.mutateAsync(report.id);
        navigate('/my-reports', { replace: true });
        return;
      }
      setConfirmAction(null);
    } catch (err) {
      const parsed = parseApiError(err, 'Could not complete that action.');
      setActionError(parsed.message);
      setConfirmAction(null);
    }
  }

  const dialogConfig = {
    close: {
      title: 'Close this report?',
      description:
        'Closing hides this listing from public browse and rejects any pending ownership claims.',
      confirmLabel: 'Close report',
      tone: 'primary',
    },
    reopen: {
      title: 'Reopen this report?',
      description: 'Reopening returns this listing to active community discovery and matching.',
      confirmLabel: 'Reopen report',
      tone: 'primary',
    },
    recover: {
      title: 'Mark item as recovered?',
      description:
        'Use this if the item was returned offline or you found it yourself. Pending claims will be closed.',
      confirmLabel: 'Mark recovered',
      tone: 'primary',
    },
    delete: {
      title: 'Delete this report?',
      description:
        'This permanently removes the report, its uploaded photos, and its claims. This action cannot be undone.',
      confirmLabel: 'Delete report',
      tone: 'danger',
    },
  }[confirmAction];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/reports"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink sm:min-h-9"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to reports
        </Link>

        <div className="flex items-center gap-2">
          <SaveButton report={report} showLabel />
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-subtle sm:min-h-9"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                Link copied
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                Share report
              </>
            )}
          </button>
        </div>
      </div>

      {feedback ? (
        <div className="mt-4">
          <SuccessBanner message={feedback} onDismiss={() => setFeedback('')} />
        </div>
      ) : null}

      {actionError ? (
        <div className="mt-4">
          <ErrorBanner title="Action could not be completed" message={actionError} />
        </div>
      ) : null}

      {/*
        Source order is the phone order: photos, the item summary (with the page's h1),
        actions, then details and matches. Explicit placement keeps the two-column desktop
        layout; the last row absorbs any extra height so the left column has no gaps.
      */}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-12 lg:grid-rows-[auto_auto_1fr] lg:gap-x-8">
        <div className="lg:col-span-7 lg:col-start-1 lg:row-start-1">
          <div className="overflow-hidden rounded-xl border border-border-hairline bg-surface">
            <div className="aspect-[16/10] overflow-hidden bg-surface-subtle">
              {activePhoto ? (
                <img
                  src={activePhoto.url}
                  alt={report.title}
                  decoding="async"
                  className="h-full w-full object-contain bg-slate-950/5"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center px-6 text-center text-sm text-ink-muted">
                  No photos were uploaded for this {report.type} report.
                </div>
              )}
            </div>

            {activePhoto ? (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-hairline px-3 py-2 text-xs text-ink-muted">
                <span>
                  {photos.length > 1
                    ? `Photo ${selectedPhotoIndex + 1} of ${photos.length}`
                    : 'Attached photo'}
                </span>
                <a
                  href={activePhoto.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center font-semibold text-brand-violet hover:text-brand-plum sm:min-h-7"
                >
                  Open full photo
                </a>
              </div>
            ) : null}

            {photos.length > 1 ? (
              <div
                className="flex gap-2 overflow-x-auto border-t border-border-hairline p-3"
                onKeyDown={(event) => {
                  if (event.key === 'ArrowRight') {
                    event.preventDefault();
                    setSelectedPhotoIndex((prev) => (prev + 1) % photos.length);
                  } else if (event.key === 'ArrowLeft') {
                    event.preventDefault();
                    setSelectedPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
                  }
                }}
              >
                {photos.map((photo, index) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setSelectedPhotoIndex(index)}
                    aria-label={`View photo ${index + 1} of ${photos.length} for ${report.title}`}
                    aria-pressed={index === selectedPhotoIndex}
                    className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                      index === selectedPhotoIndex
                        ? 'border-brand-violet'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={photo.url}
                      alt={`${report.title} preview ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <aside className="space-y-5 lg:col-span-5 lg:col-start-8 lg:row-span-3 lg:row-start-1">
          <div className="rounded-xl border border-border-hairline bg-surface p-6">
            <div className="flex flex-wrap items-center gap-2">
              <ReportTypeBadge type={report.type} />
              <ReportStatusBadge status={report.status} />
              <span className="ml-auto text-xs font-medium text-ink-muted">
                {getCategoryLabel(report.category)}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold text-ink">{report.title}</h1>

            <dl className="mt-5 space-y-3 border-t border-border-hairline pt-4 text-sm">
              {/* The icon sits inside the <dt>, so each <div> holds only a term and its value. */}
              <div className="relative pl-6.5">
                <dt className="text-xs font-medium text-ink-muted">
                  <MapPin
                    className="absolute left-0 top-0.5 h-4 w-4 text-brand-violet"
                    aria-hidden="true"
                  />
                  Location
                </dt>
                <dd className="text-ink">
                  {report.location?.area}, {report.location?.city}
                </dd>
              </div>

              <div className="relative pl-6.5">
                <dt className="text-xs font-medium text-ink-muted">
                  <Calendar
                    className="absolute left-0 top-0.5 h-4 w-4 text-brand-blue"
                    aria-hidden="true"
                  />
                  {report.type === 'lost' ? 'Date lost' : 'Date found'}
                </dt>
                <dd className="text-ink">{formatDate(report.eventDate)}</dd>
              </div>

              {colorMeta ? (
                <div className="flex items-center justify-between border-t border-border-hairline pt-3">
                  <dt className="text-xs font-medium text-ink-muted">Colour</dt>
                  <dd className="flex items-center gap-2 font-medium text-ink">
                    <span
                      aria-hidden="true"
                      className="inline-block h-3.5 w-3.5 rounded-full border border-border-strong"
                      style={{ background: colorMeta.swatch }}
                    />
                    {colorMeta.label}
                  </dd>
                </div>
              ) : null}

              <div className="flex items-center justify-between border-t border-border-hairline pt-3">
                <dt className="text-xs font-medium text-ink-muted">Posted by</dt>
                <dd>
                  {report.owner?.id ? (
                    <Link
                      to={`/users/${report.owner.id}`}
                      className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand-violet hover:text-brand-plum sm:min-h-7"
                    >
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                      {report.owner.name}
                    </Link>
                  ) : (
                    'Community member'
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between text-xs text-ink-muted">
                <dt>Reported</dt>
                <dd>{formatRelativeTime(report.createdAt)}</dd>
              </div>

              {report.recoveredAt ? (
                <div className="flex items-center justify-between text-xs text-emerald-800">
                  <dt>Recovered</dt>
                  <dd>{formatDate(report.recoveredAt)}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          {isOwner ? (
            <section
              aria-label="Manage your report"
              className="rounded-xl border border-border-hairline bg-surface p-5"
            >
              <h2 className="text-sm font-semibold text-ink">Manage report</h2>
              <div className="mt-3 flex flex-col gap-2">
                {report.status === 'open' ? (
                  <Link
                    to={`/reports/${report.id}/edit`}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle sm:min-h-10"
                  >
                    <Edit3 className="h-4 w-4" aria-hidden="true" />
                    Edit details &amp; photos
                  </Link>
                ) : null}

                {report.type === 'found' ? (
                  <Link
                    to={`/reports/${report.id}/claims`}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep sm:min-h-10"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Review ownership claims
                  </Link>
                ) : null}

                {report.status === 'open' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmAction('recover')}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 sm:min-h-10"
                    >
                      Mark as recovered
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction('close')}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle sm:min-h-10"
                    >
                      Close report
                    </button>
                  </>
                ) : null}

                {report.status === 'closed' ? (
                  <button
                    type="button"
                    onClick={() => setConfirmAction('reopen')}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-brand-blue-deep sm:min-h-10"
                  >
                    Reopen report
                  </button>
                ) : null}

                {report.status !== 'claim_approved' ? (
                  <button
                    type="button"
                    onClick={() => setConfirmAction('delete')}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-rose-200 px-4 py-2 text-sm font-medium text-rose-800 hover:bg-rose-50 sm:min-h-10"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete report
                  </button>
                ) : (
                  <p className="text-xs text-ink-muted">
                    Reports with an approved claim cannot be deleted until the claim is resolved.
                  </p>
                )}
              </div>
            </section>
          ) : (
            <>
              <ClaimSubmissionCard report={report} />
              {report.type === 'found' && report.status === 'claim_approved' ? (
                <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
                  <h2 className="font-semibold">Claim in progress</h2>
                  <p className="mt-1 text-amber-900">
                    The finder has approved an ownership claim for this item and is awaiting
                    recovery confirmation. New claims cannot be submitted while a claim is approved.
                  </p>
                </section>
              ) : null}
            </>
          )}
        </aside>

        <section
          aria-labelledby="description-heading"
          className="rounded-xl border border-border-hairline bg-surface p-6 lg:col-span-7 lg:col-start-1 lg:row-start-2"
        >
          <h2 id="description-heading" className="text-base font-semibold text-ink">
            Item details
          </h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
            {report.description}
          </p>
        </section>

        <div className="lg:col-span-7 lg:col-start-1 lg:row-start-3">
          <MatchesPanel report={report} />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={dialogConfig?.title ?? ''}
        description={dialogConfig?.description ?? ''}
        confirmLabel={dialogConfig?.confirmLabel ?? 'Confirm'}
        tone={dialogConfig?.tone ?? 'primary'}
        isSubmitting={statusMutation.isPending || deleteMutation.isPending}
        onConfirm={handleConfirmedAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
