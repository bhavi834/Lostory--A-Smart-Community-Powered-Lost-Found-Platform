import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useClaimActionMutation, useClaims } from '../api/claims.js';
import { ClaimCard } from '../components/claims/ClaimCard.jsx';
import { CLAIM_ACTION_CONFIG } from '../components/claims/claimActionConfig.js';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SuccessBanner,
} from '../components/ui/StateNotice.jsx';
import { CLAIM_STATUSES } from '../utils/constants.js';
import { parseApiError } from '../utils/errors.js';

export function ClaimsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const role = searchParams.get('role') === 'finder' ? 'finder' : 'claimant';
  const status = searchParams.get('status') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const { data, isLoading, isError, error, refetch } = useClaims({
    role,
    status,
    page,
    limit: 12,
  });
  const claimActionMutation = useClaimActionMutation();

  const [pendingDialog, setPendingDialog] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [actionError, setActionError] = useState('');

  const claims = data?.data ?? [];
  const meta = data?.meta;
  const parsedError = isError ? parseApiError(error, 'Could not load your claims.') : null;
  const dialogConfig = pendingDialog ? CLAIM_ACTION_CONFIG[pendingDialog.action] : null;

  function updateParams(updates) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (!value || (key === 'page' && value === 1)) next.delete(key);
      else next.set(key, String(value));
    }
    if (!('page' in updates)) next.delete('page');
    setSearchParams(next);
  }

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
      setActionError(parseApiError(err, 'Could not update claim.').message);
      setPendingDialog(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Ownership claims</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Track claims you submitted for found items and review claims submitted on items you found.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-border-hairline pb-4">
        <div role="tablist" aria-label="Claim role" className="flex gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={role === 'claimant'}
            onClick={() => updateParams({ role: 'claimant', status: '' })}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                updateParams({ role: 'finder', status: '' });
              }
            }}
            className={`inline-flex min-h-11 items-center rounded-lg px-4 py-2 text-sm font-semibold transition sm:min-h-10 ${
              role === 'claimant'
                ? 'bg-brand-violet text-white'
                : 'border border-border-strong bg-surface text-ink-secondary hover:text-ink'
            }`}
          >
            Claims I made
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={role === 'finder'}
            onClick={() => updateParams({ role: 'finder', status: '' })}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                updateParams({ role: 'claimant', status: '' });
              }
            }}
            className={`inline-flex min-h-11 items-center rounded-lg px-4 py-2 text-sm font-semibold transition sm:min-h-10 ${
              role === 'finder'
                ? 'bg-brand-violet text-white'
                : 'border border-border-strong bg-surface text-ink-secondary hover:text-ink'
            }`}
          >
            Claims to review
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="claims-status-filter"
            className="text-xs font-semibold text-ink-secondary"
          >
            Status
          </label>
          <select
            id="claims-status-filter"
            value={status}
            onChange={(event) => updateParams({ status: event.target.value })}
            className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-sm text-ink sm:min-h-10"
          >
            <option value="">All statuses</option>
            {CLAIM_STATUSES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {feedback ? (
        <div className="mt-4">
          <SuccessBanner message={feedback} onDismiss={() => setFeedback('')} />
        </div>
      ) : null}

      {actionError ? (
        <div className="mt-4">
          <ErrorBanner title="Could not update claim" message={actionError} />
        </div>
      ) : null}

      <div className="mt-6">
        {isLoading ? (
          <LoadingState label="Loading claims…" />
        ) : isError ? (
          <ErrorBanner
            title="Could not load claims"
            message={parsedError?.message}
            onRetry={() => refetch()}
          />
        ) : claims.length === 0 ? (
          <EmptyState
            title={
              role === 'finder'
                ? 'No claims to review yet'
                : 'You have not submitted any claims yet'
            }
            description={
              role === 'finder'
                ? 'Claims submitted by potential owners on your found reports will appear here.'
                : 'Browse open found reports and submit private ownership proof if you spot your item.'
            }
            action={
              role === 'claimant' ? (
                <Link
                  to="/reports?type=found"
                  className="rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep"
                >
                  Browse found items
                </Link>
              ) : null
            }
          />
        ) : (
          <section aria-labelledby="claims-results-heading">
            <h2 id="claims-results-heading" className="sr-only">
              {role === 'finder' ? 'Claims to review' : 'Submitted claims'}
            </h2>
            <div className="space-y-4">
              {claims.map((claim) => (
                <ClaimCard
                  key={claim.id}
                  claim={claim}
                  viewerRole={role}
                  isBusy={claimActionMutation.isPending}
                  onSelectAction={(selectedClaim, action) =>
                    setPendingDialog({ claim: selectedClaim, action })
                  }
                />
              ))}
            </div>
            <Pagination meta={meta} onPageChange={(nextPage) => updateParams({ page: nextPage })} />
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
