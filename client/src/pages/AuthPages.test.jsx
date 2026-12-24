import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client.js';
import { renderWithProviders } from '../tests/renderWithProviders.jsx';
import { LoginPage } from './LoginPage.jsx';
import { RegisterPage } from './RegisterPage.jsx';

describe('Authentication pages', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates login fields and signs in via POST /auth/login', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockRejectedValue({
      response: { status: 401, data: { error: { code: 'UNAUTHENTICATED' } } },
    });
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { data: { user: { id: '1', name: 'Asha Rao', email: 'asha@example.com' } } },
    });

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<p>Dashboard view</p>} />
      </Routes>,
      { route: '/login' },
    );

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email address')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email address/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'correct-horse-7');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/login', {
        email: 'asha@example.com',
        password: 'correct-horse-7',
      });
    });
    expect(await screen.findByText('Dashboard view')).toBeInTheDocument();
  });

  it('maps server EMAIL_TAKEN and validation errors to register form fields', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockRejectedValue({
      response: { status: 401, data: { error: { code: 'UNAUTHENTICATED' } } },
    });
    vi.spyOn(apiClient, 'post').mockRejectedValue({
      response: {
        status: 409,
        data: {
          error: {
            code: 'EMAIL_TAKEN',
            message: 'An account with this email already exists',
          },
        },
      },
    });

    renderWithProviders(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
      </Routes>,
      { route: '/register' },
    );

    await user.type(screen.getByLabelText(/Full name/i), 'Asha Rao');
    await user.type(screen.getByLabelText(/Email address/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'correct-horse-7');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('An account with this email already exists'),
    ).toBeInTheDocument();
  });
});
