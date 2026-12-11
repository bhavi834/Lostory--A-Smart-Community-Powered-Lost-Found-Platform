import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <p className="text-xs font-bold tracking-widest text-brand-violet uppercase">404</p>
      <h1 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">Page not found</h1>
      <p className="mt-3 text-sm text-ink-secondary">
        The page you are looking for does not exist or may have moved. You can return home or search
        community reports instead.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep"
        >
          Back to home
        </Link>
        <Link
          to="/reports"
          className="rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle"
        >
          Browse reports
        </Link>
      </div>
    </div>
  );
}
