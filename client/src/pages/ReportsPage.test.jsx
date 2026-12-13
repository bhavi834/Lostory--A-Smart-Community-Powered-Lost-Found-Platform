import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client.js';
import { renderWithProviders } from '../tests/renderWithProviders.jsx';
import { ReportsPage } from './ReportsPage.jsx';

const sampleReports = [
  {
    id: '666000000000000000000001',
    type: 'lost',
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
  },
];

describe('ReportsPage discovery, filtering, and pagination', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('passes search, category, city, and pagination query parameters to GET /reports', async () => {
    const user = userEvent.setup();
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject({
          response: { status: 401, data: { error: { code: 'UNAUTHENTICATED' } } },
        });
      }
      if (url === '/reports') {
        return Promise.resolve({
          data: {
            data: sampleReports,
            meta: { page: 1, limit: 12, total: 24, totalPages: 2 },
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderWithProviders(
      <Routes>
        <Route path="/reports" element={<ReportsPage />} />
      </Routes>,
      { route: '/reports' },
    );

    expect(await screen.findByText('Black leather wallet')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Search keywords/i), 'wallet');
    await user.type(screen.getByLabelText(/City/i), 'Pune');
    await user.click(screen.getByRole('button', { name: 'Apply search' }));

    await waitFor(() => {
      const reportCalls = getSpy.mock.calls.filter(([url]) => url === '/reports');
      const latestParams = reportCalls.at(-1)?.[1]?.params;
      expect(latestParams).toMatchObject({ q: 'wallet', city: 'Pune', status: 'open', page: 1 });
    });

    await user.selectOptions(screen.getByLabelText(/Category/i), 'wallet');
    await user.click(screen.getByRole('button', { name: /Next/i }));

    await waitFor(() => {
      const reportCalls = getSpy.mock.calls.filter(([url]) => url === '/reports');
      const latestParams = reportCalls.at(-1)?.[1]?.params;
      expect(latestParams).toMatchObject({ category: 'wallet', page: 2 });
    });
  });

  it('toggles mobile secondary filter disclosure, tracks active count, and resets filters', async () => {
    const user = userEvent.setup();
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject({
          response: { status: 401, data: { error: { code: 'UNAUTHENTICATED' } } },
        });
      }
      if (url === '/reports') {
        return Promise.resolve({
          data: {
            data: sampleReports,
            meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    renderWithProviders(
      <Routes>
        <Route path="/reports" element={<ReportsPage />} />
      </Routes>,
      { route: '/reports?category=wallet&city=Pune' },
    );

    expect(await screen.findByText('Black leather wallet')).toBeInTheDocument();

    const toggleButton = screen.getByRole('button', { name: /^Filters/i });
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    expect(toggleButton).toHaveAttribute('aria-controls', 'reports-secondary-filters');
    expect(toggleButton).toHaveTextContent('2');

    const secondaryPanel = document.getElementById('reports-secondary-filters');
    expect(secondaryPanel.className).toContain('hidden');

    await user.click(toggleButton);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    expect(secondaryPanel.className).toContain('mt-4 grid');

    await user.click(screen.getByRole('button', { name: 'Reset all filters' }));
    await waitFor(() => {
      const reportCalls = getSpy.mock.calls.filter(([url]) => url === '/reports');
      const latestParams = reportCalls.at(-1)?.[1]?.params;
      expect(latestParams).toEqual({
        status: 'open',
        sort: 'newest',
        page: 1,
        limit: 12,
      });
    });
    expect(screen.queryByRole('button', { name: 'Reset all filters' })).not.toBeInTheDocument();
  });
});
