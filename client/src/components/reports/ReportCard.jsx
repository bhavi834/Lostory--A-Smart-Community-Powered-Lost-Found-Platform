import { Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, getCategoryLabel, getColorMeta } from '../../utils/format.js';
import { ReportStatusBadge, ReportTypeBadge } from '../ui/StatusBadge.jsx';
import { SaveButton } from './SaveButton.jsx';

export function ReportCard({ report, eager = false }) {
  const primaryPhoto = report.photos?.[0]?.url;
  const colorMeta = getColorMeta(report.color);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-border-hairline bg-surface transition hover:border-brand-periwinkle">
      <SaveButton report={report} className="absolute top-2 right-2 z-10" />
      <Link
        to={`/reports/${report.id}`}
        className="block aspect-[16/10] overflow-hidden bg-surface-subtle"
      >
        {primaryPhoto ? (
          <img
            src={primaryPhoto}
            alt={report.title}
            className="h-full w-full object-cover"
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-4 text-center text-xs font-medium text-ink-muted">
            No photo attached · {getCategoryLabel(report.category)}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-2">
          <ReportTypeBadge type={report.type} />
          <ReportStatusBadge status={report.status} />
          <span className="ml-auto text-xs font-medium text-ink-muted">
            {getCategoryLabel(report.category)}
          </span>
        </div>

        <h3 className="mt-2.5 text-base font-semibold leading-snug text-ink">
          <Link
            to={`/reports/${report.id}`}
            className="inline-block py-0.5 hover:text-brand-violet"
          >
            {report.title}
          </Link>
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm text-ink-secondary">{report.description}</p>

        {/* One <div> per term/value pair, as <dl> allows; icons stand in for the visible labels. */}
        <dl className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1.5 pt-4 text-xs text-ink-secondary">
          <div className="col-span-2 flex items-center gap-1.5">
            <dt>
              <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="sr-only">Location</span>
            </dt>
            <dd className="truncate">
              {report.location?.area}, {report.location?.city}
            </dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt>
              <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="sr-only">{report.type === 'lost' ? 'Date lost' : 'Date found'}</span>
            </dt>
            <dd>{formatDate(report.eventDate)}</dd>
          </div>
          {colorMeta ? (
            <div className="flex items-center gap-1.5">
              <dt>
                <span
                  aria-hidden="true"
                  className="block h-2.5 w-2.5 rounded-full border border-border-strong"
                  style={{ background: colorMeta.swatch }}
                />
                <span className="sr-only">Colour</span>
              </dt>
              <dd>{colorMeta.label}</dd>
            </div>
          ) : null}
        </dl>
      </div>
    </article>
  );
}
