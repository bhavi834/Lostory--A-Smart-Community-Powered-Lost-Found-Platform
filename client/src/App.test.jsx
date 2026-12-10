import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './api/client.js';
import App from './App.jsx';

describe('App branding and navigation shell', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the landing page with official logo and recent reports', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject({
          response: { status: 401, data: { error: { code: 'UNAUTHENTICATED' } } },
        });
      }
      if (url === '/reports') {
        return Promise.resolve({
          data: {
            data: [],
            meta: { page: 1, limit: 6, total: 0, totalPages: 1 },
          },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    render(<App />);

    expect(screen.getAllByAltText(/Lostory/i).length).toBeGreaterThan(0);
    expect(await screen.findByText(/No open reports yet/i)).toBeInTheDocument();
  });
});
