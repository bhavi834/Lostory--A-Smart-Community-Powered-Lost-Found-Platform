import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client.js';
import { renderWithProviders } from '../../tests/renderWithProviders.jsx';
import { ClaimSubmissionCard } from '../claims/ClaimSubmissionCard.jsx';
import { ReportForm } from '../reports/ReportForm.jsx';
import { FormField } from './FormField.jsx';

describe('FormField accessible hint and error wiring (AUD-03)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('merges custom aria-describedby, hint, and error IDs on bare controls', () => {
    render(
      <FormField
        id="demo-field"
        label="Item title"
        hint="Keep it concise"
        error="Title is required"
      >
        <input id="demo-field" type="text" aria-describedby="external-note demo-field-error" />
      </FormField>,
    );

    const input = screen.getByLabelText(/Item title/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute(
      'aria-describedby',
      'external-note demo-field-error demo-field-hint',
    );
    expect(document.getElementById('demo-field-hint')).toHaveTextContent('Keep it concise');
    expect(document.getElementById('demo-field-error')).toHaveTextContent('Title is required');
  });

  it('links ReportForm validation errors to every invalid field', async () => {
    const user = userEvent.setup();
    render(<ReportForm mode="create" submitLabel="Post report" onSubmit={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Post report' }));

    const fieldPairs = [
      [/Title/i, 'report-title-error'],
      [/Category/i, 'report-category-error'],
      [/Description/i, 'report-description-error'],
      [/Area where lost/i, 'report-area-error'],
      [/City/i, 'report-city-error'],
    ];

    for (const [labelPattern, errorId] of fieldPairs) {
      const control = screen.getByLabelText(labelPattern);
      expect(control).toHaveAttribute('aria-invalid', 'true');
      expect(control.getAttribute('aria-describedby')?.split(/\s+/)).toContain(errorId);
      expect(document.getElementById(errorId)).toHaveAttribute('role', 'alert');
    }
  });

  it('links ClaimSubmissionCard proof hint and validation error via aria-describedby', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'claimant-1', name: 'Asha Rao' } } },
        });
      }
      if (url === '/reports/mine') {
        return Promise.resolve({
          data: { data: [], meta: { page: 1, limit: 25, total: 0, totalPages: 1 } },
        });
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    const foundReport = {
      id: 'found-1',
      type: 'found',
      status: 'open',
      owner: { id: 'finder-1', name: 'Rohan Mehta' },
    };

    renderWithProviders(<ClaimSubmissionCard report={foundReport} />, {
      route: '/reports/found-1',
    });

    const evidenceField = await screen.findByLabelText(/Private proof of ownership/i);
    await user.type(evidenceField, 'Too short');
    await user.click(screen.getByRole('button', { name: 'Submit private claim' }));

    expect(evidenceField).toHaveAttribute('aria-invalid', 'true');
    const describedIds = evidenceField.getAttribute('aria-describedby')?.split(/\s+/) ?? [];
    expect(describedIds).toContain('claim-evidence-hint');
    expect(describedIds).toContain('claim-evidence-error');
    expect(document.getElementById('claim-evidence-hint')).toBeInTheDocument();
    expect(document.getElementById('claim-evidence-error')).toHaveTextContent(
      /at least 20 characters/i,
    );
  });
});
