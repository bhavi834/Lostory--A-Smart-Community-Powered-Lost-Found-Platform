import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client.js';
import { renderWithProviders } from '../tests/renderWithProviders.jsx';
import { CreateReportPage } from './CreateReportPage.jsx';

describe('CreateReportPage lost and found reporting', () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:mock-preview');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.restoreAllMocks();
  });

  it('submits multipart FormData with location[area], location[city], and photo preview', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { data: { user: { id: 'u1', name: 'Asha Rao', email: 'asha@example.com' } } },
    });
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { data: { id: 'rep123', title: 'Blue umbrella' } },
    });

    renderWithProviders(
      <Routes>
        <Route path="/reports/new" element={<CreateReportPage />} />
        <Route path="/reports/:id" element={<p>Created report rep123</p>} />
      </Routes>,
      { route: '/reports/new?type=found' },
    );

    expect(await screen.findByText(/Tip for found items/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Item title/i), 'Blue umbrella');
    await user.selectOptions(screen.getByLabelText(/Category/i), 'accessories');
    await user.click(screen.getByLabelText(/Description/i));
    await user.paste('Navy blue folding umbrella left on the bus seat.');
    await user.type(screen.getByLabelText(/Area where found/i), 'Bus route 42');
    await user.type(screen.getByLabelText(/City/i), 'Pune');

    const file = new File(['png-bytes'], 'umbrella.png', { type: 'image/png' });
    const fileInput = screen.getByLabelText(/Photos \(optional\)/i);
    await user.upload(fileInput, file);

    expect(await screen.findByAltText('Selected upload umbrella.png')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Publish report' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(1);
    });

    const [endpoint, body, config] = postSpy.mock.calls[0];
    expect(endpoint).toBe('/reports');
    expect(config.headers['Idempotency-Key']).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
    expect(body).toBeInstanceOf(FormData);
    expect(body.get('type')).toBe('found');
    expect(body.get('location[area]')).toBe('Bus route 42');
    expect(body.get('location[city]')).toBe('Pune');
    expect(body.getAll('photos')).toHaveLength(1);
    expect(await screen.findByText('Created report rep123')).toBeInTheDocument();
  });

  it('maps backend VALIDATION_ERROR details onto individual report fields', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { data: { user: { id: 'u1', name: 'Asha Rao', email: 'asha@example.com' } } },
    });
    vi.spyOn(apiClient, 'post').mockRejectedValue({
      response: {
        status: 400,
        data: {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Request validation failed',
            details: [{ path: 'location.area', message: 'Area looks too vague' }],
          },
        },
      },
    });

    renderWithProviders(
      <Routes>
        <Route path="/reports/new" element={<CreateReportPage />} />
      </Routes>,
      { route: '/reports/new' },
    );

    await user.type(screen.getByLabelText(/Item title/i), 'Black wallet');
    await user.selectOptions(screen.getByLabelText(/Category/i), 'wallet');
    await user.type(
      screen.getByLabelText(/Description/i),
      'Slim leather wallet with metro card inside.',
    );
    await user.type(screen.getByLabelText(/Area where lost/i), 'Campus');
    await user.type(screen.getByLabelText(/City/i), 'Pune');
    await user.click(screen.getByRole('button', { name: 'Publish report' }));

    expect(await screen.findByText('Area looks too vague')).toBeInTheDocument();
  });
  it('resubmits with the same idempotency key after a failed attempt', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { data: { user: { id: 'u1', name: 'Asha Rao', email: 'asha@example.com' } } },
    });
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce({ data: { data: { id: 'rep456', title: 'Blue umbrella' } } });

    renderWithProviders(
      <Routes>
        <Route path="/reports/new" element={<CreateReportPage />} />
        <Route path="/reports/:id" element={<p>Created report rep456</p>} />
      </Routes>,
      { route: '/reports/new?type=found' },
    );

    await screen.findByText(/Tip for found items/i);
    await user.type(screen.getByLabelText(/Item title/i), 'Blue umbrella');
    await user.selectOptions(screen.getByLabelText(/Category/i), 'accessories');
    await user.click(screen.getByLabelText(/Description/i));
    await user.paste('Navy blue folding umbrella left on the bus seat.');
    await user.type(screen.getByLabelText(/Area where found/i), 'Bus route 42');
    await user.type(screen.getByLabelText(/City/i), 'Pune');

    await user.click(screen.getByRole('button', { name: 'Publish report' }));
    await waitFor(() => expect(postSpy).toHaveBeenCalledTimes(1));
    await user.click(await screen.findByRole('button', { name: 'Publish report' }));
    expect(await screen.findByText('Created report rep456')).toBeInTheDocument();

    const keys = postSpy.mock.calls.map(([, , config]) => config.headers['Idempotency-Key']);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
  });
});
