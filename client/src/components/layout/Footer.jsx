import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-border-hairline bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <img
            src="/lostory-logo.png"
            alt="Lostory"
            className="h-8 w-auto object-contain"
          />
          <p className="text-sm text-ink-secondary">
            Community-powered item recovery with private ownership verification.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-5 text-sm text-ink-secondary">
          <Link to="/reports" className="hover:text-ink">
            Browse reports
          </Link>
          <Link to="/reports/new?type=lost" className="hover:text-ink">
            Report lost
          </Link>
          <Link to="/reports/new?type=found" className="hover:text-ink">
            Report found
          </Link>
        </nav>
      </div>
    </footer>
  );
}
