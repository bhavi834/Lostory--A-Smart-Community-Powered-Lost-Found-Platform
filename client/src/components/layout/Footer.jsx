import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-border-hairline bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 md:flex-row md:items-center md:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <img src="/lostory-logo.png" alt="Lostory" className="h-8 w-auto shrink-0 object-contain" />
          <p className="text-sm text-ink-secondary">
            Community-powered item recovery with private ownership verification.
          </p>
        </div>
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-secondary md:shrink-0 md:flex-nowrap md:gap-4"
        >
          <Link
            to="/reports"
            className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-ink sm:min-h-8"
          >
            Browse reports
          </Link>
          <Link
            to="/reports/new?type=lost"
            className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-ink sm:min-h-8"
          >
            Report lost
          </Link>
          <Link
            to="/reports/new?type=found"
            className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-ink sm:min-h-8"
          >
            Report found
          </Link>
        </nav>
      </div>
    </footer>
  );
}
