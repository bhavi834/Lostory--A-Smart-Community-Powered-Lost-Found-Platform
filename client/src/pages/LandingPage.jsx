import { ArrowRight, CheckCircle2, Search, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReports } from '../api/reports.js';
import { ReportCard } from '../components/reports/ReportCard.jsx';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/StateNotice.jsx';
import { parseApiError } from '../utils/errors.js';

const RECOVERY_STEPS = [
  {
    step: '01',
    icon: Search,
    title: 'Post a clear report',
    description:
      'Describe what was lost or found with location, date, colour, and up to four photos.',
  },
  {
    step: '02',
    icon: CheckCircle2,
    title: 'Review explained matches',
    description:
      'Lostory compares open opposite-type reports using weighted category, keyword, date, and location signals.',
  },
  {
    step: '03',
    icon: ShieldCheck,
    title: 'Verify privately & recover',
    description:
      'Submit proof of ownership visible only to the finder. Once approved, both parties confirm recovery.',
  },
];

export function LandingPage() {
  const { data, isLoading, isError, error, refetch } = useReports({ limit: 6, status: 'open' });
  const recentReports = data?.data ?? [];
  const parsedError = isError ? parseApiError(error, 'Could not load recent reports.') : null;

  return (
    <div>
      <section className="border-b border-border-hairline bg-surface">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-brand-plum">
              Community-powered lost &amp; found
            </p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
              Every lost item has a story. Help bring it back home.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              Lostory connects people who lost belongings with neighbours who found them—combining
              transparent similarity matching with private ownership claims only the finder can see.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/reports/new?type=lost"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-violet px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-violet-deep sm:min-h-10"
              >
                Report a lost item
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/reports/new?type=found"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue-deep sm:min-h-10"
              >
                Report a found item
              </Link>
              <Link
                to="/reports"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-subtle sm:min-h-10"
              >
                Browse open reports
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-border-hairline bg-canvas p-5 sm:p-6">
              <div className="rounded-lg border border-border-hairline bg-surface p-5">
                <div className="flex items-center justify-between gap-2 border-b border-border-hairline pb-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-brand-plum">
                    Recovery workflow
                  </span>
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-brand-violet">
                    Private proof
                  </span>
                </div>

                <ol className="mt-4 space-y-3 text-xs">
                  <li className="rounded-lg border border-border-hairline bg-canvas p-3">
                    <p className="font-semibold text-ink">1. Structured public report</p>
                    <p className="mt-0.5 text-ink-secondary">
                      Category, area, date, and photos without exposing personal email addresses.
                    </p>
                  </li>
                  <li className="rounded-lg border border-border-hairline bg-canvas p-3">
                    <p className="font-semibold text-ink">2. Transparent match ranking</p>
                    <p className="mt-0.5 text-ink-secondary">
                      Opposite-type reports compared on category, keywords, location, colour, and date.
                    </p>
                  </li>
                  <li className="rounded-lg border border-border-hairline bg-canvas p-3">
                    <p className="font-semibold text-ink">3. Private verification &amp; recovery</p>
                    <p className="mt-0.5 text-ink-secondary">
                      Owners send identifying proof only the finder can review before confirming return.
                    </p>
                  </li>
                </ol>
              </div>
              <p className="mt-3.5 text-xs leading-relaxed text-ink-secondary">
                Privacy by design: public reports never expose your email address, and claim proof
                is restricted strictly to the claimant and finder.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="how-it-works-heading"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6"
      >
        <div className="max-w-2xl">
          <h2 id="how-it-works-heading" className="text-xl font-bold text-ink sm:text-2xl">
            How recovery works
          </h2>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Built around clear steps so stressed owners and helpful finders never have to guess.
          </p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {RECOVERY_STEPS.map(({ step, icon: Icon, title, description }) => (
            <div key={step} className="rounded-xl border border-border-hairline bg-surface p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wider text-brand-violet">{step}</span>
                <Icon className="h-4 w-4 text-brand-blue" aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-base font-semibold text-ink">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="recent-reports-heading"
        className="mx-auto max-w-6xl px-4 pb-14 sm:px-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="recent-reports-heading" className="text-xl font-bold text-ink sm:text-2xl">
              Recent community reports
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Latest open lost and found items shared across the community.
            </p>
          </div>
          <Link
            to="/reports"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-violet hover:text-brand-plum sm:min-h-9"
          >
            View all reports
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6">
          {isLoading ? (
            <LoadingState label="Loading recent community reports…" />
          ) : isError ? (
            <ErrorBanner
              title="Could not load recent reports"
              message={parsedError?.message}
              onRetry={() => refetch()}
            />
          ) : recentReports.length === 0 ? (
            <EmptyState
              title="No open reports yet"
              description="Be the first to report a lost or found item in your area."
              action={
                <Link
                  to="/reports/new"
                  className="inline-flex min-h-11 items-center rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep sm:min-h-10"
                >
                  Create a report
                </Link>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recentReports.map((report, index) => (
                <ReportCard key={report.id} report={report} eager={index < 3} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
