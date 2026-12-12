import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useClaimActionMutation, useReportClaims } from '../api/claims.js';
import { useReport } from '../api/reports.js';
import { ClaimCard } from '../components/claims/ClaimCard.jsx';
import { CLAIM_ACTION_CONFIG } from '../components/claims/claimActionConfig.js';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SuccessBanner,
} from '../components/ui/StateNotice.jsx';
import { ReportStatusBadge } from '../components/ui/StatusBadge.jsx';
import { parseApiError } from '../utils/errors.js';

export function ReportClaimsPage() {
  const { id } = useParams();

  const { data: report, isLoading: reportLoading } = useReport(id);
  const {
    data: claims = [],
    isLoading: claimsLoading,
    isError,
    error,
    refetch,
  } = useReportClaims(id);

  const claimActionMutation = useClaimActionMutation();
  const [pendingDialog, setPendingDialog] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [actionError, setActionError] = useState('');

  if (reportLoading || claimsLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <LoadingState label="Loading ownership claims…" />
      </div>
    );
  }

  if (isError) {
    const parsed = parseApiError(error, 'Could not load claims for this report.');
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link
          to={`/reports/${id}`}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to report
        </Link>
        <ErrorBanner
          title={parsed.isForbidden ? 'Finder access required' : 'Could not load claims'}
          message={parsed.message}
          onRetry={parsed.isForbidden ? null : () => refetch()}
        />
      </div>
    );
  }

  const dialogConfig = pendingDialog ? CLAIM_ACTION_CONFIG[pendingDialog.action] : null;

  async function handleConfirm(note) {
    if (!pendingDialog) return;
    setActionError('');
    setFeedback('');
    try {
      await claimActionMutation.mutateAsync({
        claimId: pendingDialog.claim.id,
        action: pendingDialog.action,
        note,
      });
      setFeedback(dialogConfig.successMessage);
      setPendingDialog(null);
    } catch (err) {
      setActionError(parseApiError(err, 'Could not complete claim action.').message);
      setPendingDialog(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        to={`/reports/${id}`}
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink sm:min-h-8"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to report
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Review ownership claims</h1>
          {report ? (
            <p className="mt-1 text-sm text-ink-secondary">
              For <span className="font-semibold text-ink">{report.title}</span>
            </p>
          ) : null}
        </div>
        {report?.status ? <ReportStatusBadge status={report.status} /> : null}
      </div>

      {feedback ? (
        <div className="mt-4">
          <SuccessBanner message={feedback} onDismiss={() => setFeedback('')} />
        </div>
      ) : null}

      {actionError ? (
        <div className="mt-4">
          <ErrorBanner title="Claim update failed" message={actionError} />
        </div>
      ) : null}

      <div className="mt-6">
        {claims.length === 0 ? (
          <EmptyState
            title="No ownership claims yet"
            description="When someone submits private proof of ownership for this found item, you can review it here."
          />
        ) : (
          <section aria-labelledby="submitted-claims-heading">
            <h2 id="submitted-claims-heading" className="sr-only">
              Submitted ownership claims
            </h2>
            <div className="space-y-4">
              {claims.map((claim) => (
                <ClaimCard
                  key={claim.id}
                  claim={claim}
                  viewerRole="finder"
                  compactReportContext
                  isBusy={claimActionMutation.isPending}
                  onSelectAction={(selectedClaim, action) =>
                    setPendingDialog({ claim: selectedClaim, action })
                  }
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDialog)}
        title={dialogConfig?.title ?? ''}
        description={dialogConfig?.description ?? ''}
        confirmLabel={dialogConfig?.confirmLabel ?? 'Confirm'}
        tone={dialogConfig?.tone ?? 'primary'}
        withNote={Boolean(dialogConfig?.withNote)}
        noteLabel={dialogConfig?.noteLabel}
        isSubmitting={claimActionMutation.isPending}
        onConfirm={handleConfirm}
        onCancel={() => setPendingDialog(null)}
      />
    </div>
  );
}
