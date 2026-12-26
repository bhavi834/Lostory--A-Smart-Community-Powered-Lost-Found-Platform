import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client.js';
import { renderWithProviders } from '../tests/renderWithProviders.jsx';
import { ReportsPage } from './ReportsPage.jsx';
import { SavedPage } from './SavedPage.jsx';

const me = { id: '665f00000000000000000009', name: 'Meera Joshi', email: 'meera@example.com' };

const wallet = {
  id: '666000000000000000000001',
  type: 'found',
  title: 'Black leather wallet',
  description: 'Slim black leather wallet near central library.',
  category: 'wallet',
  color: 'black',
  location: { area: 'Central Library', city: 'Pune' },
  eventDate: '2026-12-08T00:00:00.000Z',
  status: 'open',
  photos: [],
  owner: { id: '665f00000000000000000001', name: 'Asha Rao' },
  createdAt: '2026-12-08T10:00:00.000Z',
};

function mockApi({ savedIds = [], saved = [], searches = [] } = {}) {
  const ids = [...savedIds];
  const get = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
    const ok = (body) => Promise.resolve({ data: body });
    if (url === '/auth/me') return ok({ data: { user: me } });
    if (url === '/reports') {
      return ok({ data: [wallet], meta: { page: 1, limit: 12, total: 1, totalPages: 1 } });
    }
    if (url === '/saved/reports/ids') return ok({ data: ids });
    if (url === '/saved/reports') {
      return ok({ data: saved, meta: { page: 1, limit: 12, total: saved.length, totalPages: 1 } });
    }
    if (url === '/saved/searches') return ok({ data: searches });
    return Promise.reject(new Error(`Unexpected GET ${url}`));
  });
  const put = vi.spyOn(apiClient, 'put').mockImplementation((url) => {
    ids.push(url.split('/').pop());
    return Promise.resolve({ data: { data: { saved: true } } });
  });
  const echo = (url, body) => Promise.resolve({ data: { data: { id: 's1', ...body } } });
  const post = vi.spyOn(apiClient, 'post').mockImplementation(echo);
  const patch = vi.spyOn(apiClient, 'patch').mockImplementation(echo);
  return { get, put, post, patch };
}

describe('saved reports and searches', () => {
  afterEach(() => vi.restoreAllMocks());

  it('saves a report from the browse page with the bookmark button', async () => {
    const user = userEvent.setup();
    const { put } = mockApi();
    renderWithProviders(<ReportsPage />, { route: '/reports' });

    const button = await screen.findByRole('button', {
      name: /save report: black leather wallet/i,
    });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);

    await waitFor(() => expect(put).toHaveBeenCalledWith(`/saved/reports/${wallet.id}`));
    expect(
      await screen.findByRole('button', {
        name: /remove from saved reports: black leather wallet/i,
      }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('saves the current filters under a name', async () => {
    const user = userEvent.setup();
    const { post } = mockApi();
    renderWithProviders(<ReportsPage />, {
      route: '/reports?q=wallet&city=Pune&sort=oldest&page=2',
    });

    await user.click(await screen.findByRole('button', { name: /save this search/i }));
    await user.type(screen.getByLabelText(/name for this search/i), 'Pune wallets');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    // Sorting and paging describe the view, not the search, so they are not stored.
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/saved/searches', {
        name: 'Pune wallets',
        filters: { q: 'wallet', city: 'Pune' },
      }),
    );
    expect(await screen.findByText(/saved as “pune wallets”/i)).toBeInTheDocument();
  });

  it('renames a saved search', async () => {
    const user = userEvent.setup();
    const { patch } = mockApi({
      searches: [{ id: 's1', name: 'Pune wallets', filters: { q: 'wallet' } }],
    });
    renderWithProviders(<SavedPage />, { route: '/saved?tab=searches' });
    await user.click(
      await screen.findByRole('button', { name: /rename saved search pune wallets/i }),
    );
    const input = screen.getByLabelText(/new name for pune wallets/i);
    await user.clear(input);
    await user.type(input, 'Library wallets');
    await user.click(screen.getByRole('button', { name: /save name/i }));
    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith('/saved/searches/s1', { name: 'Library wallets' }),
    );
  });

  it('moves between tabs with the arrow keys', async () => {
    const user = userEvent.setup();
    mockApi();
    renderWithProviders(<SavedPage />, { route: '/saved' });
    const reportsTab = await screen.findByRole('tab', { name: /saved reports/i });
    expect(reportsTab).toHaveAttribute('tabindex', '0');
    reportsTab.focus();
    await user.keyboard('{ArrowRight}');
    const searchesTab = screen.getByRole('tab', { name: /saved searches/i });
    await waitFor(() => expect(searchesTab).toHaveAttribute('aria-selected', 'true'));
    expect(searchesTab).toHaveFocus();
  });

  it('shows an unavailable saved report so it can be removed', async () => {
    mockApi({
      saved: [{ id: 'a1', reportId: 'gone', savedAt: '2026-12-09T00:00:00Z', report: null }],
    });
    renderWithProviders(<SavedPage />, { route: '/saved' });
    expect(await screen.findByText(/no longer available/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /remove from saved/i })).toBeInTheDocument();
  });

  it('lists saved searches with a link that replays the filters', async () => {
    mockApi({
      searches: [{ id: 's1', name: 'Pune wallets', filters: { q: 'wallet', city: 'Pune' } }],
    });
    renderWithProviders(<SavedPage />, { route: '/saved?tab=searches' });
    const run = await screen.findByRole('link', { name: /run search/i });
    expect(run).toHaveAttribute('href', '/reports?q=wallet&city=Pune');
  });

  it('explains an empty saved list', async () => {
    mockApi();
    renderWithProviders(<SavedPage />, { route: '/saved' });
    expect(await screen.findByText(/no saved reports yet/i)).toBeInTheDocument();
  });
});
