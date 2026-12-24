import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client.js';
import { renderWithProviders } from '../tests/renderWithProviders.jsx';
import { EditReportPage } from './EditReportPage.jsx';

const editableReport = {
  id: 'rep-edit-1',
  type: 'lost',
  title: 'Black leather wallet',
  description: 'Slim black leather wallet near central library.',
  category: 'wallet',
  color: 'black',
  location: { area: 'Central Library', city: 'Pune' },
  eventDate: '2026-12-08T00:00:00.000Z',
  status: 'open',
  photos: [],
  owner: { id: 'owner-1', name: 'Asha Rao' },
  createdAt: '2026-12-08T10:00:00.000Z',
};

describe('EditReportPage unified details and photo workflow (AUD-08)', () => {
  const originalCreateObjectUrl = URL.createObjectURL;
  const originalRevokeObjectUrl = URL.revokeObjectURL;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:mock-photo');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectUrl;
    URL.revokeObjectURL = originalRevokeObjectUrl;
    vi.restoreAllMocks();
  });

  function mockReportOwnerSession(report = editableReport) {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'owner-1', name: 'Asha Rao' } } },
        });
      }
      if (url === `/reports/${report.id}`) {
        return Promise.resolve({ data: { data: report } });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
  }

  it('saves report edits and uploads queued photos sequentially when submitting', async () => {
    const user = userEvent.setup();
    mockReportOwnerSession();
    const callOrder = [];

    const patchSpy = vi.spyOn(apiClient, 'patch').mockImplementation((url) => {
      callOrder.push(`PATCH ${url}`);
      return Promise.resolve({ data: { data: editableReport } });
    });
    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((url) => {
      callOrder.push(`POST ${url}`);
      return Promise.resolve({
        data: { data: { ...editableReport, photos: [{ id: 'p1', url: '/uploads/wallet.png' }] } },
      });
    });

    renderWithProviders(
      <Routes>
        <Route path="/reports/:id/edit" element={<EditReportPage />} />
        <Route path="/reports/:id" element={<h1>Report Detail</h1>} />
      </Routes>,
      { route: `/reports/${editableReport.id}/edit` },
    );

    const titleInput = await screen.findByLabelText(/Title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Black leather wallet with zip');

    const file = new File(['image-bytes'], 'wallet.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText(/Photos \(optional\)/i), file);

    const submitButton = screen.getByRole('button', { name: 'Save changes & upload 1 photo' });
    await user.click(submitButton);

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith(
        `/reports/${editableReport.id}`,
        expect.objectContaining({ title: 'Black leather wallet with zip' }),
      );
      expect(postSpy).toHaveBeenCalledWith(
        `/reports/${editableReport.id}/photos`,
        expect.any(FormData),
      );
    });

    expect(callOrder).toEqual([
      `PATCH /reports/${editableReport.id}`,
      `POST /reports/${editableReport.id}/photos`,
    ]);
    expect(await screen.findByRole('heading', { name: 'Report Detail' })).toBeInTheDocument();
  });

  it('preserves queued photos and offers retry without claiming atomicity on photo upload failure', async () => {
    const user = userEvent.setup();
    mockReportOwnerSession();

    vi.spyOn(apiClient, 'patch').mockResolvedValue({ data: { data: editableReport } });
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce({
        response: { status: 500, data: { error: { message: 'Storage temporarily busy' } } },
      })
      .mockResolvedValueOnce({
        data: { data: { ...editableReport, photos: [{ id: 'p1', url: '/uploads/wallet.png' }] } },
      });

    renderWithProviders(
      <Routes>
        <Route path="/reports/:id/edit" element={<EditReportPage />} />
      </Routes>,
      { route: `/reports/${editableReport.id}/edit` },
    );

    await screen.findByLabelText(/Title/i);
    const file = new File(['image-bytes'], 'wallet.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText(/Photos \(optional\)/i), file);

    await user.click(screen.getByRole('button', { name: 'Save changes & upload 1 photo' }));

    expect(await screen.findByText('Details saved, photo upload failed')).toBeInTheDocument();
    expect(screen.getByText(/Nothing was discarded/i)).toBeInTheDocument();
    expect(screen.getByText('wallet.png')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Upload queued photos only' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText('Photos uploaded.')).toBeInTheDocument();
  });
});
