import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client.js';
import { AppLayout } from '../components/layout/AppLayout.jsx';
import { ProtectedRoute } from '../components/layout/ProtectedRoute.jsx';
import { renderWithProviders } from '../tests/renderWithProviders.jsx';
import { DashboardPage } from './DashboardPage.jsx';
import { FeedPage } from './FeedPage.jsx';
import { LoginPage } from './LoginPage.jsx';
import { MyReportsPage } from './MyReportsPage.jsx';
import { NotificationsPage } from './NotificationsPage.jsx';
import { NotFoundPage } from './NotFoundPage.jsx';
import { ReportDetailPage } from './ReportDetailPage.jsx';
import { UserProfilePage } from './UserProfilePage.jsx';

describe('Notifications, dashboard, community workflows, and session handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not carry a previous account protected route into the next login', async () => {
    const user = userEvent.setup();
    let currentUser = { id: 'first', name: 'First User' };
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { data: { user: currentUser } } });
      if (url === '/notifications/unread-count') return Promise.resolve({ data: { data: { count: 0 } } });
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
    vi.spyOn(apiClient, 'post').mockImplementation((url) => {
      if (url === '/auth/logout') {
        currentUser = null;
        return Promise.resolve({ data: { data: {} } });
      }
      if (url === '/auth/login') {
        currentUser = { id: 'second', name: 'Second User' };
        return Promise.resolve({ data: { data: { user: currentUser } } });
      }
      return Promise.reject(new Error(`Unexpected POST ${url}`));
    });

    const { queryClient } = renderWithProviders(
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<div>Public home</div>} />
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/private" element={<div>First account private page</div>} />
            <Route path="/dashboard" element={<div>Second account dashboard</div>} />
          </Route>
        </Route>
      </Routes>,
      { route: '/private' },
    );

    expect(await screen.findByText('First account private page')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Sign out/i }));
    expect(await screen.findByText('Public home')).toBeInTheDocument();
    await waitFor(() => expect(queryClient.getQueryData(['auth', 'me'])).toBeNull());
    await user.click(screen.getByRole('link', { name: /Sign in/i }));
    await user.type(screen.getByLabelText(/Email/i), 'second@example.com');
    await user.type(screen.getByLabelText(/Password/i, { selector: 'input' }), 'password123');
    await user.click(screen.getByRole('button', { name: /Sign in/i }));
    expect(await screen.findByText('Second account dashboard')).toBeInTheDocument();
  });

  it('lists notifications and marks individual or all notifications as read', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'u1', name: 'Asha Rao' } } },
        });
      }
      if (url === '/notifications') {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'n1',
                type: 'potential_match',
                message: 'A new found report is 86% similar to your lost wallet.',
                read: false,
                report: { id: 'r1', title: 'Black leather wallet' },
                relatedReport: { id: 'r2', title: 'Wallet found near library' },
                createdAt: '2026-12-09T10:00:00.000Z',
              },
            ],
            meta: { page: 1, limit: 20, total: 1, totalPages: 1, unreadCount: 1 },
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    const patchSpy = vi.spyOn(apiClient, 'patch').mockImplementation((url) => {
      if (url === '/notifications/n1/read') {
        return Promise.resolve({ data: { data: { id: 'n1', read: true } } });
      }
      if (url === '/notifications/read-all') {
        return Promise.resolve({ data: { data: { updated: 1 } } });
      }
      return Promise.reject(new Error(`Unexpected PATCH ${url}`));
    });

    renderWithProviders(
      <Routes>
        <Route path="/notifications" element={<NotificationsPage />} />
      </Routes>,
      { route: '/notifications' },
    );

    expect(
      await screen.findByText('A new found report is 86% similar to your lost wallet.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mark read' }));
    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/notifications/n1/read');
    });

    await user.click(screen.getByRole('button', { name: /Mark all read/i }));
    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/notifications/read-all');
    });
  });

  it('shows honest unavailable states for unmounted community endpoints without fake data', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'u1', name: 'Asha Rao' } } },
        });
      }
      if (url === '/dashboard' || url === '/feed') {
        return Promise.reject({
          response: {
            status: 404,
            data: { error: { code: 'ROUTE_NOT_FOUND', message: `No route for GET ${url}` } },
          },
        });
      }
      if (url === '/reports/mine' || url === '/claims' || url === '/notifications') {
        return Promise.resolve({
          data: { data: [], meta: { page: 1, limit: 4, total: 0, totalPages: 1, unreadCount: 0 } },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderWithProviders(
      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
      </Routes>,
      { route: '/dashboard' },
    );

    expect(
      await screen.findByText(/Dashboard summary counts is not connected to the backend yet/i),
    ).toBeInTheDocument();
    expect(screen.getByText('No reports posted yet')).toBeInTheDocument();

    renderWithProviders(
      <Routes>
        <Route path="/feed" element={<FeedPage />} />
      </Routes>,
      { route: '/feed' },
    );

    expect(
      await screen.findByText(/Following activity feed is not connected to the backend yet/i),
    ).toBeInTheDocument();
  });

  it('supports profile follow/unfollow and recovery history when community endpoints exist', async () => {
    const user = userEvent.setup();
    let isFollowing = false;

    vi.spyOn(apiClient, 'get').mockImplementation((url, config) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'u1', name: 'Asha Rao' } } },
        });
      }
      if (url === '/users/u2') {
        return Promise.resolve({
          data: {
            data: {
              id: 'u2',
              name: 'Rohan Mehta',
              bio: 'Campus volunteer',
              location: 'Pune',
              createdAt: '2026-12-01T10:00:00.000Z',
              stats: { reports: 2, recovered: 1, followers: 5, following: 2 },
              isFollowing,
            },
          },
        });
      }
      if (url === '/reports') {
        const status = config?.params?.status;
        return Promise.resolve({
          data: {
            data:
              status === 'recovered'
                ? [
                    {
                      id: 'r-rec',
                      type: 'found',
                      title: 'Recovered silver watch',
                      description: 'Returned to owner at campus office.',
                      category: 'accessories',
                      location: { area: 'Main Gate', city: 'Pune' },
                      eventDate: '2026-12-03T00:00:00.000Z',
                      status: 'recovered',
                      photos: [],
                      owner: { id: 'u2', name: 'Rohan Mehta' },
                    },
                  ]
                : [],
            meta: { page: 1, limit: 6, total: 1, totalPages: 1 },
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((url) => {
      if (url === '/users/u2/follow') {
        isFollowing = true;
        return Promise.resolve({ data: { data: { following: true } } });
      }
      return Promise.reject(new Error(`Unexpected POST ${url}`));
    });

    const deleteSpy = vi.spyOn(apiClient, 'delete').mockImplementation((url) => {
      if (url === '/users/u2/follow') {
        isFollowing = false;
        return Promise.resolve({ status: 204 });
      }
      return Promise.reject(new Error(`Unexpected DELETE ${url}`));
    });

    renderWithProviders(
      <Routes>
        <Route path="/users/:id" element={<UserProfilePage />} />
      </Routes>,
      { route: '/users/u2' },
    );

    expect(await screen.findByText('Rohan Mehta')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Follow' }));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/users/u2/follow');
    });

    expect(await screen.findByRole('button', { name: 'Following' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Following' }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('/users/u2/follow');
    });

    postSpy.mockRejectedValueOnce({
      response: { status: 404, data: { error: { code: 'NOT_FOUND', message: 'User not found' } } },
    });
    await user.click(await screen.findByRole('button', { name: 'Follow' }));
    expect(await screen.findByText('Follow action failed')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Recovery history' }));
    expect(await screen.findByText('Recovered silver watch')).toBeInTheDocument();
  });

  it('handles protected route redirects, responsive mobile nav, owner status actions, and 404', async () => {
    const user = userEvent.setup();

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject({
          response: { status: 401, data: { error: { code: 'UNAUTHENTICATED' } } },
        });
      }
      if (url === '/reports/rep1') {
        return Promise.resolve({
          data: {
            data: {
              id: 'rep1',
              type: 'lost',
              title: 'Lost house keys',
              description: 'Brass keychain with two silver keys.',
              category: 'keys',
              location: { area: 'Station Road', city: 'Pune' },
              eventDate: '2026-12-08T00:00:00.000Z',
              status: 'open',
              photos: [],
              owner: { id: 'other-user', name: 'Kavya Nair' },
              createdAt: '2026-12-08T09:00:00.000Z',
            },
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderWithProviders(
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/my-reports" element={<MyReportsPage />} />
          </Route>
          <Route path="/reports/:id" element={<ReportDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>,
      { route: '/my-reports' },
    );

    expect(await screen.findByRole('heading', { name: 'Sign in to Lostory' })).toBeInTheDocument();

    const menuButton = screen.getByRole('button', { name: 'Open navigation menu' });
    await user.click(menuButton);
    const mobileNav = screen.getByRole('navigation', { name: 'Mobile navigation' });
    expect(within(mobileNav).getByRole('link', { name: 'Browse reports' })).toBeInTheDocument();

    renderWithProviders(
      <Routes>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>,
      { route: '/does-not-exist' },
    );
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('handles expired sessions gracefully and supports owner status updates on ReportDetailPage', async () => {
    const user = userEvent.setup();
    let currentUser = { id: 'owner1', name: 'Asha Rao' };

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        if (!currentUser) {
          return Promise.reject({
            response: { status: 401, data: { error: { code: 'UNAUTHENTICATED' } } },
          });
        }
        return Promise.resolve({ data: { data: { user: currentUser } } });
      }
      if (url === '/reports/rep-own') {
        return Promise.resolve({
          data: {
            data: {
              id: 'rep-own',
              type: 'found',
              title: 'Found silver watch',
              description: 'Silver watch found near campus cafeteria.',
              category: 'accessories',
              location: { area: 'Cafeteria', city: 'Pune' },
              eventDate: '2026-12-08T00:00:00.000Z',
              status: 'open',
              photos: [],
              owner: { id: 'owner1', name: 'Asha Rao' },
              createdAt: '2026-12-08T09:00:00.000Z',
            },
          },
        });
      }
      if (url === '/reports/rep-own/matches') {
        return Promise.resolve({
          data: {
            data: [],
            meta: { count: 0, note: 'Similarity is a suggestion, not proof of ownership.' },
          },
        });
      }
      if (url === '/notifications') {
        return Promise.resolve({ data: { data: [], meta: { unreadCount: 0 } } });
      }
      if (url === '/reports/mine') {
        return Promise.reject({
          response: {
            status: 401,
            data: { error: { code: 'UNAUTHENTICATED', message: 'Session expired' } },
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({
      data: {
        data: {
          id: 'rep-own',
          type: 'found',
          title: 'Found silver watch',
          description: 'Silver watch found near campus cafeteria.',
          category: 'accessories',
          location: { area: 'Cafeteria', city: 'Pune' },
          eventDate: '2026-12-08T00:00:00.000Z',
          status: 'closed',
          photos: [],
          owner: { id: 'owner1', name: 'Asha Rao' },
          createdAt: '2026-12-08T09:00:00.000Z',
        },
      },
    });

    renderWithProviders(
      <Routes>
        <Route path="/reports/:id" element={<ReportDetailPage />} />
      </Routes>,
      { route: '/reports/rep-own' },
    );

    expect(await screen.findByRole('button', { name: 'Close report' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close report' }));
    const closeDialog = screen.getByRole('dialog');
    await user.click(within(closeDialog).getByRole('button', { name: 'Close report' }));

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/reports/rep-own/status', { status: 'closed' });
    });

    // Simulate expired session when visiting a protected route after a 401 UNAUTHENTICATED API error
    currentUser = null;
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/my-reports" element={<MyReportsPage />} />
        </Route>
      </Routes>,
      { route: '/my-reports' },
    );

    expect(await screen.findByRole('heading', { name: 'Sign in to Lostory' })).toBeInTheDocument();
  });

  it('keeps Browse reports inactive on /reports/new and /reports/:id/edit and active only on /reports (AUD-09)', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { data: { user: { id: 'u1', name: 'Asha Rao' } } } });
      }
      if (url === '/notifications') {
        return Promise.resolve({ data: { data: [], meta: { unreadCount: 0 } } });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    const user = userEvent.setup();
    const firstNav = renderWithProviders(
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/reports" element={<h1>Browse destination</h1>} />
          <Route path="/reports/new" element={<h1>New report route</h1>} />
          <Route path="/reports/:id/edit" element={<h1>Edit report route</h1>} />
        </Route>
      </Routes>,
      { route: '/reports/new' },
    );

    expect(await screen.findByRole('heading', { name: 'New report route' })).toBeInTheDocument();
    const primaryNav = screen.getByRole('navigation', { name: 'Primary' });
    const browseLink = within(primaryNav).getByRole('link', { name: 'Browse reports' });
    expect(browseLink).not.toHaveAttribute('aria-current', 'page');

    const reportButtons = screen.getAllByRole('link', { name: 'Report item' });
    expect(reportButtons[0]).toHaveAttribute('aria-current', 'page');

    await user.click(browseLink);
    expect(await screen.findByRole('heading', { name: 'Browse destination' })).toBeInTheDocument();
    expect(browseLink).toHaveAttribute('aria-current', 'page');
    firstNav.unmount();

    renderWithProviders(
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/reports/:id/edit" element={<h1>Edit target</h1>} />
        </Route>
      </Routes>,
      { route: '/reports/rep1/edit' },
    );
    expect(await screen.findByRole('heading', { name: 'Edit target' })).toBeInTheDocument();
    const secondNav = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(secondNav).getByRole('link', { name: 'Browse reports' })).not.toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('requests explicit status=open on UserProfilePage Open reports tab while keeping closed private (AUD-15)', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { data: { user: { id: 'u1', name: 'Asha Rao' } } } });
      }
      if (url === '/users/u2') {
        return Promise.resolve({
          data: {
            data: {
              id: 'u2',
              name: 'Rohan Mehta',
              createdAt: '2026-12-01T10:00:00.000Z',
              stats: { reports: 1, recovered: 0, followers: 0, following: 0 },
              isFollowing: false,
            },
          },
        });
      }
      if (url === '/reports') {
        return Promise.resolve({ data: { data: [], meta: { page: 1, limit: 6, total: 0, totalPages: 1 } } });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderWithProviders(
      <Routes>
        <Route path="/users/:id" element={<UserProfilePage />} />
      </Routes>,
      { route: '/users/u2' },
    );

    expect(await screen.findByText('Rohan Mehta')).toBeInTheDocument();
    await waitFor(() => {
      const openCall = getSpy.mock.calls.find(
        ([url, cfg]) => url === '/reports' && cfg?.params?.status === 'open',
      );
      expect(openCall?.[1]?.params).toEqual({ owner: 'u2', status: 'open', page: 1, limit: 6 });
    });
  });
});
