import { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useReports } from '../api/reports.js';
import { ReportCard } from '../components/reports/ReportCard.jsx';
import { SaveSearchControl } from '../components/reports/SaveSearchControl.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/StateNotice.jsx';
import {
  CATEGORIES,
  COLORS,
  PUBLIC_REPORT_STATUSES,
  REPORT_TYPES,
  SORT_OPTIONS,
} from '../utils/constants.js';
import { parseApiError } from '../utils/errors.js';

export function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  const qParam = searchParams.get('q') || '';
  const typeParam = searchParams.get('type') || '';
  const categoryParam = searchParams.get('category') || '';
  const colorParam = searchParams.get('color') || '';
  const cityParam = searchParams.get('city') || '';
  const statusParam = searchParams.get('status') || 'open';
  const sortParam = searchParams.get('sort') || 'newest';
  const pageParam = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const queryFilters = {
    q: qParam,
    type: typeParam,
    category: categoryParam,
    color: colorParam,
    city: cityParam,
    status: statusParam,
    sort: sortParam,
    page: pageParam,
    limit: 12,
  };

  // Status, sort and page describe how to view results, not what to look for, so they are not saved.
  const savableFilters = Object.fromEntries(
    Object.entries({
      q: qParam,
      type: typeParam,
      category: categoryParam,
      color: colorParam,
      city: cityParam,
    }).filter(([, value]) => value),
  );

  const { data, isLoading, isError, error, refetch, isFetching } = useReports(queryFilters);
  const reports = data?.data ?? [];
  const meta = data?.meta;
  const parsedError = isError ? parseApiError(error, 'Could not load reports.') : null;

  const secondaryFilterCount = [
    cityParam,
    typeParam,
    categoryParam,
    colorParam,
    statusParam !== 'open' ? statusParam : '',
    sortParam !== 'newest' ? sortParam : '',
  ].filter(Boolean).length;

  const hasActiveFilters = Boolean(qParam || secondaryFilterCount > 0);

  function updateFilters(updates) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (
        value === undefined ||
        value === null ||
        value === '' ||
        (key === 'page' && value === 1)
      ) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    }
    if (!('page' in updates)) {
      next.delete('page');
    }
    setSearchParams(next);
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextQ = String(formData.get('q') || '').trim();
    const rawCity = formData.get('city');
    updateFilters({
      q: nextQ,
      city: rawCity !== null ? String(rawCity).trim() : cityParam,
    });
  }

  function handleResetFilters() {
    setSearchParams({});
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Community reports</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Search open, matched, and recovered items across the community. Closed listings stay
            private to their owner.
          </p>
        </div>
        <Link
          to="/reports/new"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-violet-deep sm:min-h-10"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Report an item
        </Link>
      </div>

      <section
        aria-label="Filter community reports"
        className="mt-5 rounded-xl border border-border-hairline bg-surface p-3.5 sm:mt-6 sm:p-5"
      >
        <form key={`${qParam}|${cityParam}`} onSubmit={handleSearchSubmit}>
          <div className="flex flex-col gap-2.5 md:flex-row md:items-end">
            <div className="min-w-0 flex-1">
              <label htmlFor="filter-q" className="block text-xs font-semibold text-ink-secondary">
                Search keywords
              </label>
              <div className="relative mt-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="filter-q"
                  name="q"
                  type="search"
                  maxLength={100}
                  defaultValue={qParam}
                  placeholder="Wallet, keys, library, metro…"
                  className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted md:min-h-10"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 md:shrink-0">
              <button
                type="submit"
                className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-blue-deep md:min-h-10 md:flex-initial"
              >
                Apply search
              </button>

              <button
                type="button"
                aria-expanded={mobileFiltersOpen}
                aria-controls="reports-secondary-filters"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle md:hidden"
              >
                <SlidersHorizontal className="h-4 w-4 text-brand-violet" aria-hidden="true" />
                <span>Filters</span>
                {secondaryFilterCount > 0 ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-50 px-1.5 text-xs font-bold text-brand-plum">
                    {secondaryFilterCount}
                  </span>
                ) : null}
                {mobileFiltersOpen ? (
                  <ChevronUp className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                )}
              </button>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  aria-label="Reset all filters"
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm font-medium text-ink hover:bg-surface-subtle md:min-h-10 md:min-w-10"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <div
            id="reports-secondary-filters"
            className={`${
              mobileFiltersOpen ? 'mt-4 grid' : 'hidden'
            } gap-3 border-t border-border-hairline pt-4 sm:grid-cols-2 md:mt-4 md:grid md:grid-cols-3 lg:grid-cols-6`}
          >
            <div>
              <label
                htmlFor="filter-city"
                className="block text-xs font-semibold text-ink-secondary"
              >
                City
              </label>
              <input
                id="filter-city"
                name="city"
                type="text"
                maxLength={80}
                defaultValue={cityParam}
                placeholder="Exact city (e.g. Pune)"
                className="mt-1 min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted md:min-h-10"
              />
            </div>

            <div>
              <label
                htmlFor="filter-type"
                className="block text-xs font-semibold text-ink-secondary"
              >
                Report type
              </label>
              <select
                id="filter-type"
                value={typeParam}
                onChange={(event) => updateFilters({ type: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink md:min-h-10"
              >
                <option value="">All types</option>
                {REPORT_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-category"
                className="block text-xs font-semibold text-ink-secondary"
              >
                Category
              </label>
              <select
                id="filter-category"
                value={categoryParam}
                onChange={(event) => updateFilters({ category: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink md:min-h-10"
              >
                <option value="">All categories</option>
                {CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-color"
                className="block text-xs font-semibold text-ink-secondary"
              >
                Colour
              </label>
              <select
                id="filter-color"
                value={colorParam}
                onChange={(event) => updateFilters({ color: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink md:min-h-10"
              >
                <option value="">Any colour</option>
                {COLORS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-status"
                className="block text-xs font-semibold text-ink-secondary"
              >
                Status
              </label>
              <select
                id="filter-status"
                value={statusParam}
                onChange={(event) => updateFilters({ status: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink md:min-h-10"
              >
                {PUBLIC_REPORT_STATUSES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-sort"
                className="block text-xs font-semibold text-ink-secondary"
              >
                Sort by
              </label>
              <select
                id="filter-sort"
                value={sortParam}
                onChange={(event) => updateFilters({ sort: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink md:min-h-10"
              >
                {SORT_OPTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </section>

      <div className="mt-6">
        {isAuthenticated && Object.keys(savableFilters).length > 0 ? (
          <div className="mb-4">
            {/* Keyed by the filters so a new search starts with a fresh form. */}
            <SaveSearchControl key={JSON.stringify(savableFilters)} filters={savableFilters} />
          </div>
        ) : null}
        {meta ? (
          <p className="mb-4 text-sm text-ink-secondary">
            Showing <span className="font-semibold text-ink">{reports.length}</span> of{' '}
            <span className="font-semibold text-ink">{meta.total}</span> report
            {meta.total === 1 ? '' : 's'}
            {isFetching && !isLoading ? ' · Updating…' : ''}
          </p>
        ) : null}

        {isLoading ? (
          <LoadingState label="Searching community reports…" />
        ) : isError ? (
          <ErrorBanner
            title="Could not load reports"
            message={parsedError?.message}
            onRetry={() => refetch()}
          />
        ) : reports.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? 'No reports match your filters' : 'No reports found'}
            description={
              hasActiveFilters
                ? 'Try clearing one or more filters or broadening your search terms.'
                : 'No community reports are currently open in this view.'
            }
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle sm:min-h-10"
                >
                  Clear all filters
                </button>
              ) : (
                <Link
                  to="/reports/new"
                  className="inline-flex min-h-11 items-center rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep sm:min-h-10"
                >
                  Post a report
                </Link>
              )
            }
          />
        ) : (
          <section aria-labelledby="browse-results-heading">
            <h2 id="browse-results-heading" className="sr-only">
              Community report results
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {reports.map((report, index) => (
                <ReportCard key={report.id} report={report} eager={index < 6} />
              ))}
            </div>
            <Pagination meta={meta} onPageChange={(page) => updateFilters({ page })} />
          </section>
        )}
      </div>
    </div>
  );
}
