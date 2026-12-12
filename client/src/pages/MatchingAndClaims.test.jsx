import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client.js';
import { renderWithProviders } from '../tests/renderWithProviders.jsx';
import { ReportClaimsPage } from './ReportClaimsPage.jsx';
import { ReportDetailPage } from './ReportDetailPage.jsx';

const foundReport = {
  id: '666100000000000000000001',
  type: 'found',
  title: 'Wallet found near library',
  description: 'Black leather wallet with a college ID card.',
  category: 'wallet',
  color: 'black',
  location: { area: 'Library reading room', city: 'Pune' },
  eventDate: '2026-12-09T00:00:00.000Z',
  status: 'open',
  photos: [],
  owner: { id: 'finder1', name: 'Rohan Mehta' },
  createdAt: '2026-12-09T10:00:00.000Z',
};

describe('Matching results, private claim submission, and finder review', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays explainable matches with disclaimer and submits a private claim', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'claimant1', name: 'Asha Rao' } } },
        });
      }
      if (url === `/reports/${foundReport.id}`) {
        return Promise.resolve({ data: { data: foundReport } });
      }
      if (url === `/reports/${foundReport.id}/matches`) {
        return Promise.resolve({
          data: {
            data: [
              {
                report: {
                  id: '666000000000000000000001',
                  type: 'lost',
                  title: 'Black leather wallet',
                  location: { area: 'Central Library', city: 'Pune' },
                  eventDate: '2026-12-08T00:00:00.000Z',
                },
                score: 86,
                breakdown: {
                  category: { weight: 0.25, score: 1, reason: 'Same category: wallet' },
                  description: {
                    weight: 0.3,
                    score: 0.75,
                    reason: 'Shared keywords: black, leather, wallet',
                  },
                },
              },
            ],
            meta: {
              count: 1,
              note: 'Similarity is a suggestion, not proof of ownership.',
            },
          },
        });
      }
      if (url === '/reports/mine') {
        return Promise.resolve({
          data: {
            data: [{ id: '666000000000000000000001', title: 'Black leather wallet' }],
            meta: { page: 1, limit: 25, total: 1, totalPages: 1 },
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { data: { id: 'claim1', status: 'pending' } },
    });

    renderWithProviders(
      <Routes>
        <Route path="/reports/:id" element={<ReportDetailPage />} />
      </Routes>,
      { route: `/reports/${foundReport.id}` },
    );

    expect(await screen.findByText('86% similarity')).toBeInTheDocument();
    expect(
      screen.getByText('Similarity is a suggestion, not proof of ownership.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Same category: wallet')).toBeInTheDocument();

    await user.click(screen.getByLabelText(/Private proof of ownership/i));
    await user.paste('Card slot has a torn lining and there is a photo of my dog behind the ID.');
    await user.selectOptions(
      screen.getByLabelText(/Link your lost report/i),
      '666000000000000000000001',
    );
    await user.click(screen.getByRole('button', { name: 'Submit private claim' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(`/reports/${foundReport.id}/claims`, {
        evidence: 'Card slot has a torn lining and there is a photo of my dog behind the ID.',
        lostReportId: '666000000000000000000001',
      });
    });

    expect(
      await screen.findByText(/Ownership claim submitted\. The finder has been notified\./i),
    ).toBeInTheDocument();
  });

  it('lets the finder approve an ownership claim and confirm recovery', async () => {
    const user = userEvent.setup();
    let claimState = 'pending';

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'finder1', name: 'Rohan Mehta' } } },
        });
      }
      if (url === `/reports/${foundReport.id}`) {
        return Promise.resolve({ data: { data: foundReport } });
      }
      if (url === `/reports/${foundReport.id}/claims`) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'claim1',
                status: claimState,
                evidence: 'Photo of my dog behind the college ID card.',
                message: 'Can meet at the campus gate.',
                report: { id: foundReport.id, title: foundReport.title, status: 'open' },
                claimant: { id: 'claimant1', name: 'Asha Rao' },
                finder: { id: 'finder1', name: 'Rohan Mehta' },
                createdAt: '2026-12-09T11:00:00.000Z',
              },
            ],
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((url) => {
      if (url === '/claims/claim1/approve') {
        claimState = 'approved';
        return Promise.resolve({
          data: { data: { id: 'claim1', status: 'approved', report: { id: foundReport.id } } },
        });
      }
      if (url === '/claims/claim1/confirm-recovery') {
        claimState = 'recovered';
        return Promise.resolve({
          data: { data: { id: 'claim1', status: 'recovered', report: { id: foundReport.id } } },
        });
      }
      return Promise.reject(new Error(`Unexpected POST ${url}`));
    });

    renderWithProviders(
      <Routes>
        <Route path="/reports/:id/claims" element={<ReportClaimsPage />} />
      </Routes>,
      { route: `/reports/${foundReport.id}/claims` },
    );

    expect(
      await screen.findByText('Photo of my dog behind the college ID card.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Claim by Asha Rao' })).toBeInTheDocument();
    expect(screen.queryByText(/Finder:\s*Rohan Mehta/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Approve claim' }));
    const approveDialog = screen.getByRole('dialog');
    await user.type(
      within(approveDialog).getByLabelText(/Handover or review note/i),
      'Meet at main desk at 4pm',
    );
    await user.click(within(approveDialog).getByRole('button', { name: 'Approve claim' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/claims/claim1/approve', {
        note: 'Meet at main desk at 4pm',
      });
    });

    expect(await screen.findByRole('button', { name: 'Confirm recovery' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm recovery' }));
    const confirmDialog = screen.getByRole('dialog');
    await user.click(within(confirmDialog).getByRole('button', { name: 'Confirm recovery' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/claims/claim1/confirm-recovery', {});
    });
  });

  it('forwards owned lostReportId from matches to claims and ignores unowned query IDs (AUD-11)', async () => {
    const user = userEvent.setup();
    const myLostReport = {
      id: 'lost-owned-1',
      type: 'lost',
      title: 'Blue campus backpack',
      description: 'Navy blue canvas backpack with maths textbook.',
      category: 'bags',
      color: 'blue',
      location: { area: 'Science Block', city: 'Pune' },
      eventDate: '2026-12-08T00:00:00.000Z',
      status: 'open',
      photos: [],
      owner: { id: 'claimant1', name: 'Asha Rao' },
      createdAt: '2026-12-08T09:00:00.000Z',
    };

    const otherFoundReport = {
      ...foundReport,
      id: 'found-match-1',
      title: 'Found blue backpack',
    };

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'claimant1', name: 'Asha Rao' } } },
        });
      }
      if (url === `/reports/${myLostReport.id}`) {
        return Promise.resolve({ data: { data: myLostReport } });
      }
      if (url === `/reports/${otherFoundReport.id}`) {
        return Promise.resolve({ data: { data: otherFoundReport } });
      }
      if (url === `/reports/${myLostReport.id}/matches`) {
        return Promise.resolve({
          data: {
            data: [
              {
                report: {
                  id: otherFoundReport.id,
                  type: 'found',
                  title: otherFoundReport.title,
                  location: otherFoundReport.location,
                  eventDate: otherFoundReport.eventDate,
                },
                score: 91,
                breakdown: {
                  category: { weight: 0.25, score: 1, reason: 'Same category: bags' },
                },
              },
            ],
            meta: { count: 1, note: 'Similarity is a suggestion, not proof of ownership.' },
          },
        });
      }
      if (url === `/reports/${otherFoundReport.id}/matches`) {
        return Promise.resolve({
          data: { data: [], meta: { count: 0, note: 'Similarity note' } },
        });
      }
      if (url === '/reports/mine') {
        return Promise.resolve({
          data: {
            data: [{ id: myLostReport.id, title: myLostReport.title }],
            meta: { page: 1, limit: 25, total: 1, totalPages: 1 },
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { data: { id: 'claim-linked', status: 'pending' } },
    });

    const firstView = renderWithProviders(
      <Routes>
        <Route path="/reports/:id" element={<ReportDetailPage />} />
      </Routes>,
      { route: `/reports/${myLostReport.id}` },
    );

    const claimMatchLink = await screen.findByRole('link', { name: /Inspect & claim match/i });
    expect(claimMatchLink).toHaveAttribute(
      'href',
      `/reports/${otherFoundReport.id}?lostReportId=${myLostReport.id}`,
    );

    await user.click(claimMatchLink);
    expect(await screen.findByRole('heading', { name: otherFoundReport.title })).toBeInTheDocument();

    const linkedSelect = await screen.findByLabelText(/Link your lost report/i);
    await waitFor(() => {
      expect(linkedSelect).toHaveValue(myLostReport.id);
    });
    firstView.unmount();

    renderWithProviders(
      <Routes>
        <Route path="/reports/:id" element={<ReportDetailPage />} />
      </Routes>,
      { route: `/reports/${otherFoundReport.id}?lostReportId=unowned-foreign-id` },
    );

    const secondSelect = await screen.findByLabelText(/Link your lost report/i);
    expect(secondSelect).toHaveValue('');

    await user.click(screen.getByLabelText(/Private proof of ownership/i));
    await user.paste('Has my name written inside the front pocket flap above the zipper.');
    await user.click(screen.getByRole('button', { name: 'Submit private claim' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(`/reports/${otherFoundReport.id}/claims`, {
        evidence: 'Has my name written inside the front pocket flap above the zipper.',
        lostReportId: undefined,
      });
    });
  });
});
