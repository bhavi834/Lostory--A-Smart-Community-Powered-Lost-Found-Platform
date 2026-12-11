const REPORT_TYPE_STYLES = {
  lost: 'bg-rose-50 text-rose-800 border-rose-200',
  found: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

const REPORT_TYPE_LABELS = {
  lost: 'Lost',
  found: 'Found',
};

const REPORT_STATUS_STYLES = {
  open: 'bg-indigo-50 text-brand-plum border-indigo-200',
  claim_approved: 'bg-amber-50 text-amber-900 border-amber-200',
  recovered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-200',
};

const REPORT_STATUS_LABELS = {
  open: 'Open',
  claim_approved: 'Claim approved',
  recovered: 'Recovered',
  closed: 'Closed',
};

const CLAIM_STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-900 border-amber-200',
  approved: 'bg-indigo-50 text-brand-plum border-indigo-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  withdrawn: 'bg-slate-100 text-slate-700 border-slate-200',
  cancelled: 'bg-slate-100 text-slate-700 border-slate-200',
  recovered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

const CLAIM_STATUS_LABELS = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
  cancelled: 'Cancelled',
  recovered: 'Recovered',
};

export function ReportTypeBadge({ type }) {
  const style = REPORT_TYPE_STYLES[type] ?? 'bg-slate-100 text-slate-800 border-slate-200';
  const label = REPORT_TYPE_LABELS[type] ?? type;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tracking-wide uppercase ${style}`}
    >
      {label}
    </span>
  );
}

export function ReportStatusBadge({ status }) {
  const style = REPORT_STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-800 border-slate-200';
  const label = REPORT_STATUS_LABELS[status] ?? status;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}

export function ClaimStatusBadge({ status }) {
  const style = CLAIM_STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-800 border-slate-200';
  const label = CLAIM_STATUS_LABELS[status] ?? status;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}
