import { useState } from 'react';
import { Lock } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useSubmitClaimMutation } from '../../api/claims.js';
import { useMyReports } from '../../api/reports.js';
import { useAuth } from '../../hooks/useAuth.js';
import { parseApiError } from '../../utils/errors.js';
import { FormField } from '../ui/FormField.jsx';
import { ErrorBanner, SuccessBanner } from '../ui/StateNotice.jsx';

export function ClaimSubmissionCard({ report }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const requestedLostReportId = searchParams.get('lostReportId') || '';

  const [evidence, setEvidence] = useState('');
  const [message, setMessage] = useState('');
  const [lostReportSelection, setLostReportSelection] = useState(null);
  const [clientErrors, setClientErrors] = useState({});
  const [submittedClaim, setSubmittedClaim] = useState(null);

  const isOwner = Boolean(isAuthenticated && user?.id && report.owner?.id === user.id);
  const canClaim = report.type === 'found' && report.status === 'open' && !isOwner;

  const { data: myLostData } = useMyReports(
    { type: 'lost', status: 'open', limit: 25 },
    { enabled: Boolean(isAuthenticated && canClaim) },
  );
  const myOpenLostReports = myLostData?.data ?? [];

  // Never trust lostReportId URL parameters blindly: only select an ID owned and open in myOpenLostReports.
  const verifiedRequestedLostId = myOpenLostReports.some(
    (item) => item.id === requestedLostReportId,
  )
    ? requestedLostReportId
    : '';
  const selectedLostReportId =
    lostReportSelection !== null
      ? myOpenLostReports.some((item) => item.id === lostReportSelection)
        ? lostReportSelection
        : ''
      : verifiedRequestedLostId;

  const submitMutation = useSubmitClaimMutation(report.id);

  if (!canClaim) return null;

  if (!isAuthenticated) {
    return (
      <section
        aria-labelledby="claim-heading"
        className="rounded-xl border border-border-hairline bg-surface p-5"
      >
        <h2 id="claim-heading" className="text-base font-semibold text-ink">
          Think this item is yours?
        </h2>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Sign in to submit private proof of ownership. Only the finder can read your claim
          evidence.
        </p>
        <Link
          to="/login"
          state={{ from: location }}
          className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-brand-violet px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-violet-deep"
        >
          Sign in to claim this item
        </Link>
      </section>
    );
  }

  const parsedError = submitMutation.isError
    ? parseApiError(submitMutation.error, 'Could not submit your claim.')
    : null;
  const fieldErrors = { ...(parsedError?.fieldErrors ?? {}), ...clientErrors };

  function validate() {
    const next = {};
    const trimmedEvidence = evidence.trim();
    if (trimmedEvidence.length < 20) {
      next.evidence = 'Describe your proof of ownership in at least 20 characters';
    } else if (trimmedEvidence.length > 2000) {
      next.evidence = 'Evidence must be at most 2000 characters';
    }
    if (message.trim().length > 500) {
      next.message = 'Note must be at most 500 characters';
    }
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setClientErrors(nextErrors);
      return;
    }
    setClientErrors({});
    try {
      const claim = await submitMutation.mutateAsync({
        evidence: evidence.trim(),
        message: message.trim(),
        lostReportId: selectedLostReportId || undefined,
      });
      setSubmittedClaim(claim);
      setEvidence('');
      setMessage('');
      setLostReportSelection('');
    } catch {
      // Displayed via parsedError
    }
  }

  return (
    <section
      aria-labelledby="claim-heading"
      className="rounded-xl border border-border-hairline bg-surface p-5"
    >
      <h2 id="claim-heading" className="text-base font-semibold text-ink">
        Claim this item
      </h2>

      <div className="mt-3 flex items-start gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-brand-plum">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-violet" aria-hidden="true" />
        <span>
          Your ownership evidence is <strong>private</strong>—only the finder who posted this report
          can view it.
        </span>
      </div>

      {submittedClaim ? (
        <div className="mt-4 space-y-3">
          <SuccessBanner message="Ownership claim submitted. The finder has been notified." />
          <Link
            to="/claims"
            className="inline-flex text-sm font-semibold text-brand-violet hover:text-brand-plum"
          >
            View my claims →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          {parsedError && Object.keys(parsedError.fieldErrors).length === 0 ? (
            <div className="space-y-2">
              <ErrorBanner title="Could not submit claim" message={parsedError.message} />
              {parsedError.code === 'DUPLICATE_CLAIM' ? (
                <Link
                  to="/claims"
                  className="inline-block text-xs font-semibold text-brand-violet hover:text-brand-plum"
                >
                  Manage your existing claim in My Claims →
                </Link>
              ) : null}
            </div>
          ) : null}

          <FormField
            id="claim-evidence"
            label="Private proof of ownership"
            required
            hint={`${evidence.trim().length}/2000 characters (at least 20). Include details not shown in the listing.`}
            error={fieldErrors.evidence}
          >
            <textarea
              id="claim-evidence"
              name="evidence"
              rows={4}
              required
              minLength={20}
              maxLength={2000}
              value={evidence}
              onChange={(event) => {
                setEvidence(event.target.value);
                if (clientErrors.evidence) {
                  setClientErrors((prev) => ({ ...prev, evidence: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.evidence)}
              placeholder="Specific scratches, serial digits, items inside a pocket, wallpaper, or keychain details…"
              className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted"
            />
          </FormField>

          <FormField
            id="claim-message"
            label="Short note to the finder (optional)"
            hint={`${message.length}/500 characters`}
            error={fieldErrors.message}
          >
            <textarea
              id="claim-message"
              name="message"
              rows={2}
              maxLength={500}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="When and where you think you lost it, or how to coordinate pickup."
              className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted"
            />
          </FormField>

          {myOpenLostReports.length > 0 ? (
            <FormField
              id="claim-lost-report"
              label="Link your lost report (optional)"
              hint={
                verifiedRequestedLostId && selectedLostReportId === verifiedRequestedLostId
                  ? 'Pre-selected from your suggested match. If recovery is confirmed, this lost report will also be marked recovered.'
                  : 'If recovery is confirmed, the linked lost report will also be marked recovered.'
              }
              error={fieldErrors.lostReportId}
            >
              <select
                id="claim-lost-report"
                name="lostReportId"
                value={selectedLostReportId}
                onChange={(event) => setLostReportSelection(event.target.value)}
                className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink sm:min-h-10"
              >
                <option value="">Do not link a lost report</option>
                {myOpenLostReports.map((lostItem) => (
                  <option key={lostItem.id} value={lostItem.id}>
                    {lostItem.title}
                  </option>
                ))}
              </select>
            </FormField>
          ) : null}

          <button
            type="submit"
            disabled={submitMutation.isPending}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-violet px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-violet-deep disabled:opacity-60"
          >
            {submitMutation.isPending ? 'Submitting claim…' : 'Submit private claim'}
          </button>
        </form>
      )}
    </section>
  );
}
