import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, formatRelativeTime } from '../../utils/format.js';
import { Button } from '../ui/Button.jsx';
import { ClaimStatusBadge, ReportStatusBadge } from '../ui/StatusBadge.jsx';
import { ClaimTimeline } from './ClaimTimeline.jsx';

export function ClaimCard({
  claim,
  viewerRole,
  onSelectAction,
  isBusy = false,
  compactReportContext = false,
}) {
  const isFinder = viewerRole === 'finder';
  const isClaimant = viewerRole === 'claimant';

  return (
    <article className="rounded-xl border border-border-hairline bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ClaimStatusBadge status={claim.status} />
            {!compactReportContext &&
            claim.report?.status &&
            claim.report.status !== claim.status ? (
              <ReportStatusBadge status={claim.report.status} />
            ) : null}
            <span className="text-xs text-ink-muted">
              Submitted {formatRelativeTime(claim.createdAt)}
            </span>
          </div>

          <h3 className="mt-2 text-base font-semibold text-ink">
            {compactReportContext ? (
              claim.claimant?.id ? (
                <Link to={`/users/${claim.claimant.id}`} className="hover:text-brand-violet">
                  Claim by {claim.claimant.name || 'Community member'}
                </Link>
              ) : (
                `Claim by ${claim.claimant?.name || 'Community member'}`
              )
            ) : claim.report?.id ? (
              <Link to={`/reports/${claim.report.id}`} className="hover:text-brand-violet">
                {claim.report.title}
              </Link>
            ) : (
              'Found item report'
            )}
          </h3>
        </div>

        <div className="text-right text-xs text-ink-secondary">
          {!compactReportContext ? (
            <p>
              Claimant:{' '}
              {claim.claimant?.id ? (
                <Link
                  to={`/users/${claim.claimant.id}`}
                  className="font-semibold text-brand-violet hover:text-brand-plum"
                >
                  {claim.claimant.name}
                </Link>
              ) : (
                'User'
              )}
            </p>
          ) : null}
          {!compactReportContext ? (
            <p className="mt-0.5">
              Finder:{' '}
              {claim.finder?.id ? (
                <Link
                  to={`/users/${claim.finder.id}`}
                  className="font-semibold text-brand-violet hover:text-brand-plum"
                >
                  {claim.finder.name}
                </Link>
              ) : (
                'User'
              )}
            </p>
          ) : null}
        </div>
      </div>

      <ClaimTimeline status={claim.status} viewerRole={viewerRole} />

      {claim.lostReport?.id ? (
        <p className="mt-2 text-xs text-ink-secondary">
          Linked lost report:{' '}
          <Link
            to={`/reports/${claim.lostReport.id}`}
            className="font-medium text-brand-blue hover:underline"
          >
            {claim.lostReport.title}
          </Link>
        </p>
      ) : null}

      {claim.message ? (
        <div className="mt-3 rounded-lg bg-canvas px-3.5 py-2.5 text-sm text-ink-secondary">
          <p className="text-xs font-semibold text-ink">Message</p>
          <p className="mt-1 whitespace-pre-line">{claim.message}</p>
        </div>
      ) : null}

      <div className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50/45 px-3.5 py-3">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-plum">
          <Lock className="h-3.5 w-3.5 text-brand-violet" aria-hidden="true" />
          Private proof of ownership
        </p>
        <p className="mt-1 whitespace-pre-line text-sm text-ink">{claim.evidence}</p>
      </div>

      {claim.reviewNote ? (
        <div className="mt-3 rounded-lg border border-border-hairline bg-surface-subtle px-3.5 py-2.5 text-xs text-ink-secondary">
          <span className="font-semibold text-ink">Review note: </span>
          {claim.reviewNote}
        </div>
      ) : null}

      {claim.decidedAt || claim.recoveredAt ? (
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-muted">
          {claim.decidedAt ? <span>Decided {formatDate(claim.decidedAt)}</span> : null}
          {claim.recoveredAt ? (
            <span className="font-medium text-emerald-800">
              Recovered {formatDate(claim.recoveredAt)}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-hairline pt-3">
        {isFinder && claim.status === 'pending' ? (
          <>
            <Button disabled={isBusy} onClick={() => onSelectAction(claim, 'approve')}>
              Approve claim
            </Button>
            <Button
              variant="danger"
              disabled={isBusy}
              onClick={() => onSelectAction(claim, 'reject')}
            >
              Reject claim
            </Button>
          </>
        ) : null}

        {isClaimant && claim.status === 'pending' ? (
          <Button
            variant="secondary"
            disabled={isBusy}
            onClick={() => onSelectAction(claim, 'withdraw')}
          >
            Withdraw claim
          </Button>
        ) : null}

        {claim.status === 'approved' ? (
          <>
            <Button
              variant="success"
              disabled={isBusy}
              onClick={() => onSelectAction(claim, 'confirm-recovery')}
            >
              Confirm recovery
            </Button>
            <Button
              variant="secondary"
              disabled={isBusy}
              onClick={() => onSelectAction(claim, 'cancel')}
            >
              Cancel approval
            </Button>
          </>
        ) : null}
      </div>
    </article>
  );
}
