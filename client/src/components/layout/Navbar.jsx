import { useEffect, useState } from 'react';
import { Bell, LogOut, Menu, Plus, User, X } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLogoutMutation } from '../../api/auth.js';
import { useUnreadNotificationCount } from '../../api/notifications.js';
import { useAuth } from '../../hooks/useAuth.js';

function navLinkClass({ isActive }) {
  return `inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium transition lg:min-h-9 ${
    isActive
      ? 'bg-indigo-50 text-brand-plum'
      : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
  }`;
}

export function Navbar() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const routeKey = `${location.pathname}${location.search}`;
  const [openRouteKey, setOpenRouteKey] = useState(null);
  const mobileOpen = openRouteKey === routeKey;

  const { data: unreadCount = 0 } = useUnreadNotificationCount(isAuthenticated);
  const logoutMutation = useLogoutMutation();

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleEscape = (event) => {
      if (event.key === 'Escape') setOpenRouteKey(null);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [mobileOpen]);

  async function handleLogout() {
    try {
      // Leave protected routes before clearing auth, so their redirect cannot retain this account's path.
      navigate('/', { replace: true, flushSync: true });
      await logoutMutation.mutateAsync();
    } catch {
      // Logout query error is non-blocking; session state clears on next check.
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border-hairline bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="flex shrink-0 items-center rounded-lg py-1 focus-visible:outline-2"
          aria-label="Lostory home"
        >
          <img
            src="/lostory-logo.png"
            alt="Lostory — Every lost item has a story."
            className="h-12 w-auto object-contain sm:h-14"
          />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          <NavLink to="/reports" end className={navLinkClass}>
            Browse reports
          </NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to="/feed" className={navLinkClass}>
                Following
              </NavLink>
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/my-reports" className={navLinkClass}>
                My reports
              </NavLink>
              <NavLink to="/saved" className={navLinkClass}>
                Saved
              </NavLink>
              <NavLink to="/claims" className={navLinkClass}>
                Claims
              </NavLink>
            </>
          ) : null}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <NavLink
            to="/reports/new"
            className={({ isActive }) =>
              `inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-brand-violet px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-brand-violet-deep ${
                isActive ? 'bg-brand-violet-deep ring-2 ring-brand-periwinkle/50' : ''
              }`
            }
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Report item
          </NavLink>

          {isAuthenticated ? (
            <>
              <Link
                to="/notifications"
                aria-label={
                  unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'
                }
                className="relative inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-border-hairline p-2 text-ink-secondary transition hover:bg-surface-subtle hover:text-ink"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 ? (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-blue px-1 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                ) : null}
              </Link>

              <Link
                to={`/users/${user.id}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-hairline px-3 py-1.5 text-sm font-medium text-ink transition hover:bg-surface-subtle"
              >
                <User className="h-4 w-4 text-brand-violet" aria-hidden="true" />
                <span className="max-w-28 truncate">{user.name}</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                disabled={logoutMutation.isPending}
                aria-label="Sign out"
                className="inline-flex min-h-9 min-w-9 items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-sm font-medium text-ink-secondary transition hover:bg-surface-subtle hover:text-ink disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex min-h-9 items-center rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition hover:bg-surface-subtle hover:text-ink"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-9 items-center rounded-lg border border-border-strong px-3.5 py-2 text-sm font-semibold text-ink transition hover:bg-surface-subtle"
              >
                Create account
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Link
            to="/reports/new"
            className="hidden min-h-11 items-center gap-1.5 rounded-lg bg-brand-violet px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-brand-violet-deep sm:inline-flex"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Report item
          </Link>
          {isAuthenticated ? (
            <Link
              to="/notifications"
              aria-label={
                unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'
              }
              className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border-hairline p-2 text-ink-secondary"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-blue px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </Link>
          ) : null}

          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setOpenRouteKey((prev) => (prev === routeKey ? null : routeKey))}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border-hairline p-2 text-ink"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-border-hairline bg-surface px-4 py-4 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            <NavLink to="/reports" end className={navLinkClass}>
              Browse reports
            </NavLink>
            <NavLink to="/reports/new" className={navLinkClass}>
              Report lost or found item
            </NavLink>

            {isAuthenticated ? (
              <>
                <NavLink to="/dashboard" className={navLinkClass}>
                  Dashboard
                </NavLink>
                <NavLink to="/my-reports" className={navLinkClass}>
                  My reports
                </NavLink>
                <NavLink to="/saved" className={navLinkClass}>
                  Saved
                </NavLink>
                <NavLink to="/claims" className={navLinkClass}>
                  Claims
                </NavLink>
                <NavLink to="/feed" className={navLinkClass}>
                  Following feed
                </NavLink>
                <NavLink to="/notifications" className={navLinkClass}>
                  Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}
                </NavLink>
                <NavLink to={`/users/${user.id}`} className={navLinkClass}>
                  Profile ({user.name})
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={logoutMutation.isPending}
                  className="mt-2 flex min-h-11 items-center gap-2 rounded-lg border border-border-hairline px-3 py-2 text-left text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border-hairline pt-3">
                <Link
                  to="/login"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-strong px-3 py-2 text-center text-sm font-medium text-ink"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-violet px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Create account
                </Link>
              </div>
            )}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
